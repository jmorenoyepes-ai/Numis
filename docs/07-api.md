# 07 · Contrato de la API

Base: `https://numis-drab.vercel.app/api/v1` · JSON · HTTPS.
Los esquemas de entrada y salida están en `packages/shared/src/schemas/` (Zod); esta página es el resumen. En el Sprint 0 se genera un `openapi.json` a partir de esos esquemas (con `zod-to-openapi`) para probar con Bruno o Postman.

## Convenciones
- **Autenticación:** `Authorization: Bearer <access_token de Supabase>`. El servidor lo verifica con Supabase y obtiene el `user_id`.
- **Fechas:** ISO 8601 en UTC (`2026-12-15T17:05:00.000Z`); fechas de calendario `YYYY-MM-DD`.
- **Dinero:** enteros en pesos.
- **Errores:** siempre con esta forma:
```json
{ "error": { "code": "USERNAME_TAKEN", "message": "Ese usuario ya está pedido", "details": {} } }
```
| HTTP | `code` típicos |
|---|---|
| 400 | `VALIDATION_ERROR` |
| 401 | `UNAUTHORIZED`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND` |
| 409 | `USERNAME_TAKEN`, `EMAIL_TAKEN` |
| 400 / 410 | `CODE_INVALID`, `CODE_EXPIRED` (código del banco, HU-92) |
| 429 | `RATE_LIMITED` |
| 500 | `INTERNAL` |
| 503 | `EMAIL_UNAVAILABLE` (el servidor no tiene SMTP) |

## Endpoints

### Salud
`GET /health` → `200 { "ok": true, "version": "1.0.0" }`

### Autenticación
| Método y ruta | Auth | Cuerpo / query | Respuesta |
|---|---|---|---|
| `GET /auth/username-available?u=juanito` | No | | `{ available: boolean }` |
| `POST /auth/signup` | No | `{ email, username, password, displayName, acceptedPolicyVersion }` | `201 { session, profile }` |
| `POST /auth/login` | No | `{ identifier, password }` (correo **o** usuario) | `200 { session, profile }` |
| `POST /auth/recover` | No | `{ email }` | `202` siempre (no revela si el correo existe) |

- `session` = `{ access_token, refresh_token, expires_at }`. La app llama `supabase.auth.setSession(session)` y desde ahí **supabase-js refresca el token solo**.
- `signup` crea el usuario en Supabase Auth y la fila de `profiles` en una sola operación; si falla la segunda, borra la primera.
- `acceptedPolicyVersion` debe ser la versión vigente de la política de privacidad (`PRIVACY_POLICY_VERSION` de `shared`); si no, 400. El servidor guarda `{ version, accepted_at }` en `app_metadata.privacy_policy` del usuario de Supabase Auth, que solo se cambia con la clave secreta (RNF-18).
- `login` con usuario: el servidor busca el correo por `username` (con la service role) e inicia sesión. Devuelve el mismo error para usuario inexistente o contraseña incorrecta.

### Perfil
| Método y ruta | Cuerpo | Respuesta |
|---|---|---|
| `GET /me` | | `{ profile }` |
| `PATCH /me` | `{ displayName?, avatarColor?, prefs? }` | `{ profile }` |
| `POST /me/password` | `{ currentPassword, newPassword }` | `204`. `401 INVALID_CREDENTIALS` si la actual no es correcta; la nueva debe ser distinta |
| `DELETE /me` | `{ confirmUsername }` | `204` — borra el usuario de Auth y, en cascada, todos sus datos. `400` si el usuario no coincide. El celular luego borra sus datos locales, como al cerrar sesión |
| `POST /me/avatar` | | `{ path, uploadUrl }`: ruta nueva en la carpeta del usuario y URL firmada para subir la foto (PUT binario, `image/jpeg`, máx. 2 MB). Borra las fotos viejas que no sean la actual |
| `GET /me/avatar?path=` | | `{ url }` firmada por 1 h. `403` si la ruta no está en la carpeta del usuario |
| `DELETE /me/avatar` | | `204`: borra todas las fotos del usuario (`DELETE /me` también las borra) |

> Las preferencias también viajan por el sync como parte de `profiles`; `PATCH /me` existe para la web.

### Sincronización (ver [06-sincronizacion](06-sincronizacion.md))

**`POST /sync/push`**
```json
{
  "deviceId": "0193f0c2-…",
  "changes": [
    { "table": "transactions",
      "row": { "id": "0193f0c3-…", "type": "expense", "amount": 3200,
               "pocket_id": "…", "category_id": "…", "note": null,
               "occurred_at": "2026-12-15T12:30:00.000Z", "source": "manual",
               "created_at": "…", "updated_at": "…", "deleted_at": null } }
  ]
}
```
Máx. 200 cambios por petición. Respuesta `200`:
```json
{ "results": [
  { "id": "0193f0c3-…", "status": "accepted", "serverVersion": 18422 },
  { "id": "0193f0c4-…", "status": "conflict", "serverRow": { "…": "…" } },
  { "id": "0193f0c5-…", "status": "invalid",  "reason": "amount debe ser > 0" }
] }
```

**`GET /sync/pull?cursor=18000&limit=500`**
```json
{ "changes": [ { "table": "pockets", "row": { "…": "…", "server_version": 18001 } } ],
  "nextCursor": 18422,
  "hasMore": false }
```
Ordenado por `server_version` ascendente, incluye filas con `deleted_at`.

### Exportación
La app y la web arman el archivo en el dispositivo (sin endpoint): la app con sus datos locales y la web con `GET /web/data`.

Formato del archivo (RF-AUTH-10), el mismo en la app y la web: `movementsToCsv()` de `packages/shared/src/calc/csv.ts`.
- Columnas: `Fecha` (AAAA-MM-DD), `Hora` (HH:mm, hora local), `Tipo` (Gasto, Ingreso, Traslado, Aporte a meta, Retiro de meta), `Monto` (pesos enteros, sin signo ni puntos), `Categoría`, `Bolsillo`, `Bolsillo destino`, `Meta`, `Nota`.
- Separador `;` (Excel en español usa la coma para decimales), UTF-8 con BOM para las tildes, fin de línea CRLF, del más viejo al más nuevo, sin borrados.
- Un texto que empieza con `=`, `+`, `-` o `@` lleva un `'` adelante, para que la hoja de cálculo nunca lo ejecute como fórmula.
- Nombre: `numis-movimientos-AAAA-MM-DD.csv`. En el celular se comparte con la hoja del sistema (`expo-sharing`); si ese módulo falta en la APK, se comparte como texto.

### Para la web (Fase 7, HU-70..HU-73)
La web no usa el token `Bearer`: la sesión vive en **cookies `httpOnly`** (`numis_at` y `numis_rt`, `SameSite=Lax`, `Secure` en https), así ningún script de la página puede leer los tokens. Las escrituras además exigen que el `Origin` sea el mismo sitio (protección CSRF).

| Método y ruta | Qué hace |
|---|---|
| `POST /web/session` | Mismo cuerpo y reglas que `/auth/login` (incluido el límite por IP). Pone las cookies y responde `{ profile }`. |
| `DELETE /web/session` | Borra las cookies → `204`. |
| `GET /web/data` | `{ profile, pockets, categories, goals, transactions }` del usuario, sin borrados. Lee con el mismo `sync_pull` de la app. Si el token venció, lo renueva con `numis_rt` y manda cookies nuevas; sin sesión válida → `401` (el panel manda a `/login`). |
| `POST /web/changes` | `{ changes: [{ table, row }] }` (máx. 50) para `pockets`, `categories`, `goals` y `transactions`. Crear, editar o borrar (con `deleted_at`). El servidor pone `user_id` de la sesión y `updated_at` con su reloj, y guarda con el mismo `sync_push`: lo que se edita en la web llega a los celulares por el pull. Un cambio inválido solo → `400` con el motivo. |

Los reportes se calculan **en el navegador** con `buildReport` de `shared/calc` (los mismos números que la app), y el CSV también se arma en el navegador con `movementsToCsv()`. Por eso no hacen falta `/reports/summary` ni `/export.csv`, que se habían previsto antes: el servidor corre en UTC y la hora del CSV debe ser la local de quien descarga.

### Fase 9: avisos por correo y conexión simulada de banco (HU-91, HU-92)
| Método y ruta | Qué hace |
|---|---|
| `POST /bank-links` | Cuerpo `{ pocketId, bank, accountType: "savings"\|"checking", last4, holder }` (`bankLinkStartSchema`). El bolsillo debe existir en el servidor (la app sincroniza antes) y ser de tipo `bank`. Crea un código de 6 dígitos, guarda solo su HMAC y lo envía al correo de la cuenta → `201 { linkId, expiresAt, emailHint }`. Máx. 5 códigos por usuario cada 10 min. Sin SMTP → `503 EMAIL_UNAVAILABLE` (en desarrollo el código sale en la consola del servidor). |
| `POST /bank-links/verify` | `{ linkId, code }`. Vence a los 10 min (`410 CODE_EXPIRED`), máx. 5 intentos (`400 CODE_INVALID` con `details.attemptsLeft`, luego `429`). Si es correcto pone `bank_name`, `account_mask` ("•••• 1234") y `linked_at` en el bolsillo (sube `server_version`, así llega a los celulares por el pull) → `{ pocketId, bank_name, account_mask, linked_at }`. |
| `GET /cron/recordatorios` | Solo Vercel Cron, con `Authorization: Bearer $CRON_SECRET` (`vercel.json`, todos los días 13:00 UTC = 8 a. m. en Colombia). Envía el recordatorio de los recurrentes de **mañana** → `{ sent }`. |

Además, `POST /sync/push` y `POST /web/changes`, **después de responder** (`after()` de Next), envían un correo por cada **ingreso** nuevo y por cada movimiento de un **recurrente** (cobro o pago), si el usuario no apagó "Avisos por correo" (`profiles.prefs.notifications.email`). Cada aviso se registra en `email_events` (`user_id, kind, ref` único): un push repetido nunca manda el mismo correo dos veces. Movimientos de hace más de 2 días no se avisan. Un fallo del correo nunca rompe la sincronización.

### Fase 10: entrar a la web con el QR del celular (HU-93)
| Método y ruta | Qué hace |
|---|---|
| `POST /web/qr` | Solo desde la misma web (Origin). Crea un QR → `201 { linkId, token, code, expiresAt }` y guarda en la cookie `httpOnly` `numis_qr_<linkId>` (ruta `/api/v1/web/qr`, 5 min) el secreto del navegador. El QR lleva `numis://vincular?t=<token>`. Máx. 20 por IP cada 10 min. |
| `GET /web/qr/:id` | La web pregunta cada 2 s. Sin la cookie de ese QR → `404`. → `{ status: "pending"\|"scanned"\|"approved"\|"rejected"\|"expired" }`. Con `approved` la respuesta trae las cookies de sesión (una sola vez; luego `expired`). |
| `POST /qr-links/claim` | Celular con sesión. `{ token }` o `{ code }` → ata el QR a esa cuenta → `{ linkId, code, browser, expiresAt }`. Ya usado o de otra cuenta → `404`; vencido → `410 CODE_EXPIRED`. Máx. 10 por usuario cada 10 min. |
| `POST /qr-links/decide` | `{ linkId, approve }` → `{ status: "approved"\|"rejected" }`. La sesión de la web se crea con un enlace mágico de Supabase hecho y canjeado en el servidor (no se envía correo). |
| `GET /app` | Redirige a `APP_DOWNLOAD_URL` (https) o a `/descargar`. |


## Límites
- `signup`, `login`, `recover`: además de los límites de Supabase, máx. 10 intentos por IP cada 10 min (en memoria o con Upstash gratis).
- Tamaño máximo del cuerpo: 1 MB.
