# 08 · Seguridad y privacidad

## Flujo de primer uso

```mermaid
flowchart TD
  A[Abrir la app] --> B{¿Hay sesión guardada?}
  B -- No --> C[Bienvenida → Registro o Login<br/>requiere internet]
  C --> D{¿El dispositivo tiene<br/>huella/rostro/PIN?}
  D -- Sí --> E[Confirmar desbloqueo una vez]
  D -- No --> F[Recomendar configurarlo<br/>Abrir ajustes · Seguir sin bloqueo]
  E --> G[Onboarding: categorías y saldo inicial] --> H[Inicio]
  F --> G
  B -- Sí --> I{¿Bloqueo activo y<br/>pasó el tiempo de rebloqueo?}
  I -- Sí --> J[Pantalla de bloqueo<br/>huella/PIN del sistema] --> H
  I -- No --> H
```

## Sesión
- Supabase entrega `access_token` (corto) y `refresh_token`. Ambos se guardan en **`expo-secure-store`** (Keychain en iOS, Keystore en Android) mediante el adaptador de almacenamiento de supabase-js. Como SecureStore admite ~2 KB por valor, el adaptador (`src/lib/secure-storage.ts`) parte la sesión en trozos.
- Saber quién inició sesión **no** depende de internet ni de los tokens: el id del usuario se guarda en `device_settings` y su perfil en SQLite (RF-AUTH-06).
- Sin internet no se refresca nada y la app sigue funcionando; los tokens solo se necesitan para sincronizar.
- La contraseña **nunca** se guarda en el dispositivo.

## Bloqueo
- `expo-local-authentication` con `disableDeviceFallback: false`: si la huella falla, el sistema ofrece el **PIN/patrón del dispositivo** (decisión del equipo: no hay PIN propio de la app).
- Se registra la hora en que la app pasa a segundo plano (`AppState`). Al volver, si pasó más del tiempo configurado (inmediato / 30 s / 1 min / 5 min) → pantalla de bloqueo.
- Mientras está bloqueada no se monta **ningún** componente que lea datos financieros.
- Al pasar a `inactive`/`background` se pone una capa que tapa el contenido en el selector de apps (RF-LOCK-04).
- Si el usuario quita la huella/PIN del celular después, la app lo detecta al abrir y vuelve a mostrar la recomendación.

## Modo bolsillo (RF-LOCK-06)
Equilibrio entre rapidez y privacidad: **se puede escribir, no se puede leer**.
- Se entra solo desde acción rápida, widget o notificación de recordatorio, con la app bloqueada.
- Ruta aislada `bolsillo/registro` que **no** está dentro del grupo `(app)`: no tiene pestañas ni navegación.
- Muestra nombres de categorías, bolsillos y favoritos, y el **precio fijo de cada favorito** (lo puso el usuario en el atajo; no es un saldo). **Ningún otro monto existente**: ni saldos, ni historial, ni metas.
- Al guardar: confirmación + "Desbloquear para ver más". Cualquier intento de navegar pide el desbloqueo.
- Se puede desactivar en Ajustes › Seguridad; desactivado, los accesos directos piden desbloqueo primero.
- **Registro por voz** (`bolsillo/voz`, HU-80) sigue las mismas reglas: con la app bloqueada solo escribe, y lo único que muestra es lo que acabas de decir. El micrófono se usa solo mientras esa pantalla escucha; el reconocimiento lo hace el servicio de voz del sistema (Google o Apple), y Numis no guarda el audio.

## Datos en el dispositivo
| Dato | Dónde | Protección |
|---|---|---|
| Tokens | SecureStore | Cifrado por el sistema |
| Movimientos y demás | SQLite | En APK: **SQLCipher** (`numis-secure.db`) con una llave aleatoria de 256 bits (expo-crypto) guardada en SecureStore. La primera vez, los datos de un `numis.db` sin cifrar se copian con `sqlcipher_export` y ese archivo se borra. En Expo Go: sin cifrar (solo desarrollo). Ver `apps/mobile/src/db/encryption.ts` |
| Preferencias del dispositivo | SQLite `device_settings` | — |
| Registros de depuración | Solo en desarrollo | Nunca registrar montos ni tokens |

## Servidor
- La API valida el token en **cada** petición y usa el `user_id` del token, nunca uno enviado por el cliente.
- **RLS** activo en todas las tablas (segunda barrera).
- `SUPABASE_SERVICE_ROLE_KEY` solo en `apps/server` (variables de entorno de Vercel). Nunca en el repo ni en la app.
- Validación Zod de todo lo que entra.
- Mensajes de error que no revelan si un correo o usuario existe (login, recuperar).
- **Correos (Fase 9):** se envían por SMTP con una contraseña de aplicación que vive solo en las variables del servidor. Nunca incluyen saldos totales; avisan solo del movimiento.
- **Banco simulado (HU-92):** nunca se pide la clave del banco; del número de cuenta solo viajan y se guardan los últimos 4 dígitos. El código de 6 dígitos se guarda como HMAC-SHA256, vence en 10 min, admite 5 intentos y hay máx. 5 códigos por usuario cada 10 min.
- **Entrar con QR (HU-93):** el QR lleva un token aleatorio de 24 bytes; se guarda solo su SHA-256. Solo el navegador que lo pidió (secreto en cookie `httpOnly` `SameSite=Strict`) recibe la sesión, una vez. El celular muestra el navegador y el código antes de confirmar, para que nadie te haga escanear su QR (*QR-jacking*). Vence en 3 min.
- **Permisos mínimos en Postgres:** `anon` no tiene ningún permiso sobre las tablas y `authenticated` solo `select`, `insert` y `update` (RLS encima). Supabase da por defecto `TRUNCATE`, `TRIGGER` y `REFERENCES`; `20261221100000_permisos_minimos.sql` los quita, también para tablas futuras.

## Amenazas consideradas
| Amenaza | Mitigación |
|---|---|
| Alguien toma el celular desbloqueado | Bloqueo propio de la app con rebloqueo configurable |
| Mirar el selector de apps | Capa que tapa el contenido |
| Robo del celular y extracción de archivos | SQLCipher + llave en Keystore/Keychain |
| Un usuario pide datos de otro | Token + filtro por `user_id` + RLS |
| Fuerza bruta en login | Límites de Supabase + límite por IP |
| Reloj del celular manipulado para ganar conflictos | El servidor ajusta `updated_at` futuros |
| Fuga de la service role | Solo en el servidor; revisar con `git-secrets`/escaneo de GitHub |

## Privacidad (Ley 1581 de 2012)
- Pantalla de **política de privacidad** y casilla de aceptación en el registro. El texto vive en `packages/shared/src/legal/privacyPolicy.ts` (lo usan la app y la web) con su versión `PRIVACY_POLICY_VERSION`; el registro solo acepta la versión vigente y el servidor guarda qué versión aceptó cada persona y cuándo (`app_metadata.privacy_policy`). Si el texto cambia en algo importante, se sube la versión y se vuelve a pedir la aceptación.
- Datos mínimos: correo, usuario, nombre visible y los movimientos.
- **Exportar** (CSV) y **eliminar la cuenta** desde Ajustes.
- No hay analítica de terceros en la v1.
