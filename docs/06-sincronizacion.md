# 06 · Sincronización offline-first

Este es el corazón técnico de Numis. **Leerlo completo antes de tocar `src/sync/` o `/api/v1/sync/*`.**

## Idea en una frase
El celular guarda todo en SQLite y marca lo nuevo como **pendiente**. Cuando hay internet: **primero sube** lo pendiente (push) y **después baja** lo que cambió en otros dispositivos (pull), usando un **cursor** numérico.

## Estados de un registro local

```mermaid
stateDiagram-v2
  [*] --> pending: crear / editar / borrar (local)
  pending --> synced: push aceptado y local_version sin cambios
  pending --> pending: push aceptado pero se editó mientras tanto
  pending --> error: el servidor lo rechazó por validación
  error --> pending: el usuario lo corrige
  synced --> pending: nueva edición local
  synced --> synced: pull trae una versión más nueva
```

## Escribir localmente (repositorios)
Toda escritura pasa por un repositorio que hace, en una sola transacción SQLite:
```ts
row.updated_at    = nowIsoUtc()
row.sync_status   = 'pending'
row.local_version = row.local_version + 1
// borrar = row.deleted_at = nowIsoUtc() (más lo de arriba). Nunca DELETE.
```

## Ciclo de sincronización

```mermaid
sequenceDiagram
  participant App as Motor de sync (celular)
  participant API as /api/v1/sync
  participant PG as Postgres
  Note over App: Disparador: internet vuelve, abrir app,<br/>volver del fondo, cada 5 min, pull-to-refresh
  App->>App: ¿Hay sesión y red? ¿Ya hay un ciclo corriendo? (mutex)
  loop PUSH en lotes de 200
    App->>API: POST /sync/push {changes[]}
    API->>PG: upsert con regla "gana el más reciente"
    API-->>App: {results[]: accepted | conflict(serverRow) | invalid(reason)}
    App->>App: accepted → synced (si local_version no cambió)<br/>conflict → aplicar serverRow<br/>invalid → sync_status='error'
  end
  loop PULL hasta hasMore=false
    App->>API: GET /sync/pull?cursor=N&limit=500
    API->>PG: filas con server_version > N (todas las tablas)
    API-->>App: {changes[], nextCursor, hasMore}
    App->>App: aplicar cada fila (regla abajo)<br/>guardar cursor = nextCursor
  end
```

### Orden de las tablas
Para respetar llaves foráneas, push y pull van en este orden:
`profiles → pockets → categories → goals → recurring_rules → quick_templates → budgets → transactions`.

### Regla del push (servidor)
Por cada cambio recibido, dentro de una transacción:
1. Validar con el esquema Zod de `shared` y que `user_id` = usuario del token. Si falla → `invalid`.
2. Si `updated_at` del cliente está más de 5 min **en el futuro** respecto al servidor → se ajusta a la hora del servidor (protege contra relojes mal configurados).
3. Si la fila **no existe** → insertar → `accepted`.
4. Si existe y `incoming.updated_at > existing.updated_at` → actualizar → `accepted`.
5. Si no → **no** se actualiza → `conflict` con la fila del servidor.

El push es **idempotente**: reenviar el mismo lote (por ejemplo, si se cayó la red antes de la respuesta) no duplica nada, porque el `id` ya existe y el `updated_at` es igual.

### Regla del pull (celular)
Por cada fila que llega:
- Si no existe localmente → insertar como `synced`.
- Si existe y está `synced` → sobrescribir.
- Si existe y está `pending`:
  - si `local.updated_at > remote.updated_at` → **conservar la local** (se subirá en el siguiente push);
  - si no → sobrescribir y marcar `synced`.

Los cambios propios también vuelven en el pull (porque el servidor les asignó un `server_version` nuevo). Es normal y no causa problemas.

### Confirmación segura tras el push
```ts
// Solo marca synced si nadie editó la fila mientras viajaba el push
UPDATE t SET sync_status='synced', server_version=:sv
WHERE id=:id AND local_version=:versionEnviada
```

### Foto de perfil (RF-SET-02)
La foto es un archivo en Supabase Storage (bucket **privado** `avatars`, carpeta `<user_id>/`). Lo que viaja por el sync es `profiles.prefs.avatar = { path }`. El paso de la foto va dentro del mismo ciclo (`src/sync/avatar.ts`):
1. **Antes del push** (`sendAvatar`): si en este celular se eligió o quitó una foto (`device_settings` › `profile_photo_pending`), se pide `POST /me/avatar`, se sube el archivo en binario a la URL firmada y se cambia `prefs.avatar`. Si se quitó, `DELETE /me/avatar` y se borra `prefs.avatar`. El push lleva el perfil.
2. **Después del pull** (`receiveAvatar`): si `prefs.avatar.path` no es la foto que este celular ya tiene (`profile_photo_remote`), se descarga con `GET /me/avatar?path=`, o se borra la local.
- Un cambio local sin enviar le gana a lo que llega del servidor. Un error de la foto nunca frena la sincronización de los datos: se reintenta en el siguiente ciclo.
- Sin internet, la foto nueva se ve de una vez en este celular y llega a los otros cuando haya conexión.

## Primer inicio de sesión en un dispositivo
1. Cursor = 0. Pull completo (paginado), mostrando "Trayendo tus datos…" con progreso.
2. Los datos por defecto (bolsillo Efectivo, categorías sugeridas) **solo** se crean en el registro de una cuenta nueva, nunca al iniciar sesión, para no duplicarlos.

## Cierre de sesión
1. Si hay `pending` y hay red → sincronizar primero.
2. Si hay `pending` y no hay red → advertir: "Tienes N cambios sin subir. Si cierras sesión se pierden."
3. Borrar la base local, el cursor y los tokens.

## Reintentos y errores
- Errores de red o 5xx → espera exponencial: 5 s, 15 s, 1 min, 5 min (máx.). Sin alertas en la interfaz; solo el indicador de pendiente.
- 401 → intentar refrescar el token una vez; si falla, pedir iniciar sesión de nuevo **sin borrar** los datos locales.
- `invalid` → la fila queda en `error` y se lista en Ajustes › Sincronización con el motivo.

## Dónde vive cada pieza
- **Servidor:** las rutas `/api/v1/sync/push` y `/pull` (`apps/server/src/features/sync`) validan con Zod y llaman a las funciones SQL `sync_push` y `sync_pull` (migración `20261216100000_sincronizacion.sql`). La regla "gana el más reciente" se decide **dentro de Postgres**, fila por fila y de forma atómica. Solo la clave de servidor puede ejecutarlas.
- **Cursor sin saltos:** `sync_push` toma un candado por usuario (`pg_advisory_xact_lock`), así los `server_version` de cada usuario se confirman en orden y el pull nunca se salta una fila que aún no estaba confirmada.
- **Llaves foráneas:** dentro del push se revisan fila por fila (`set constraints all immediate`) para marcar solo esa fila como `invalid`; por eso el servidor ordena el lote por tablas antes de escribir.
- **Fechas:** la API devuelve todo `*_at` como ISO UTC con milisegundos (`…000Z`), porque el celular compara `updated_at` como texto.
- **Perfil:** por el sync solo viajan nombre, color y preferencias; el usuario no cambia.
- **Celular:** `src/sync/engine.ts` (push y pull contra SQLite), `scheduler.ts` (reintentos y cada 5 min) y `useSync.ts` (disparadores: abrir la app, volver del fondo, volver el internet con `expo-network`, y estado para Ajustes). Las filas rechazadas guardan su motivo en la tabla local `sync_errors`.

## Lo que NO hace la v1
- Sincronización en segundo plano con la app cerrada (posible después con `expo-background-task`).
- Limpieza de registros borrados (tombstones): se conservan para siempre; el volumen es pequeño.
- Fusión campo a campo: gana el registro completo más reciente.

## Casos de prueba obligatorios (ver [14-pruebas](14-pruebas.md))
1. Crear 3 movimientos sin red → volver la red → 3 en el servidor, 0 pendientes.
2. Push interrumpido y reenviado → sin duplicados.
3. Editar la misma fila en dos dispositivos → queda la más reciente en ambos.
4. Editar una fila **mientras** su push está en vuelo → queda `pending` y se vuelve a subir.
5. Borrar en A, editar antes (en tiempo) en B → el borrado gana.
6. Reloj de B adelantado 1 hora → el servidor ajusta `updated_at`.
7. Recurrente generado en A y B → una sola fila en el servidor.
8. Pull de 2.000 filas paginado → cursor correcto, sin saltos.
