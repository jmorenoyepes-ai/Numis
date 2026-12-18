# Nota de Handoff — Parte D · Diseño Web (`marlon777-design`)

> **Fecha:** 2026-12-18  
> **Rama local / base revisada:** `main` (último commit del compañero: `8e5d7dc` · PR #51)  
> **Alcance:** Rediseño web completo, tipografía minimalista (`Plus Jakarta Sans`), Inicio con QR rápido + confirmación antes de entrar, espacio QR para link de la app, cierre de pendientes de Fase 6/8 en móvil y limpieza de textos técnicos.

## 1. Qué cambios hice (Resumen exacto)
- **Sistema de diseño y tipografía minimalista (`docs/10-sistema-de-diseno.md`):**
  - Se actualizó [layout.tsx](apps/server/src/app/layout.tsx) y [globals.css](apps/server/src/app/globals.css) eliminando `Fraunces` (serif) y peso `700`; toda la web usa únicamente **`Plus Jakarta Sans` (`400`, `500`, `600`)** con los colores exactos Terracota del celular (claro y oscuro).
- **Componentes QR reutilizables (sin librerías externas):**
  - [QrCodeSvg.tsx](apps/server/src/components/web/QrCodeSvg.tsx): generador QR real en TypeScript puro (ISO/IEC 18004 nivel M) con zona blanca protectora para lectura confiable en iOS y Android incluso en modo oscuro.
  - [QrQuickLogin.tsx](apps/server/src/components/web/QrQuickLogin.tsx): flujo visual de los **8 estados** (`qr_ready`, `scanning`, `awaiting_confirmation`, `confirmed`, `expired`, `cancelled`, `error`, `mobile_fallback`) más `AppLinkQrCard` para el QR del enlace de la app móvil.
- **Pantallas web modificadas y nuevas (`apps/server/src/app/`):**
  - `/` ([page.tsx](apps/server/src/app/page.tsx)): Inicio con acceso rápido por QR (modal), tarjeta de **"Viaje a Santa Marta"** conectada al simulador de redondeo, gráfica semanal interactiva, espacio dedicado para el QR del link de la app (`AppLinkQrCard`) y enlaces a todas las rutas.
  - `/login` ([login/page.tsx](apps/server/src/app/login/page.tsx)): selector **Usuario y clave** / **Con código QR**, además de enlaces a `/registro` y `/recuperar`.
  - `/registro` ([registro/page.tsx](apps/server/src/app/registro/page.tsx)), `/recuperar` ([recuperar/page.tsx](apps/server/src/app/recuperar/page.tsx)), `/privacidad` ([privacidad/page.tsx](apps/server/src/app/privacidad/page.tsx)).
  - `/panel` ([panel/page.tsx](apps/server/src/app/panel/page.tsx)), [useNumisData.ts](apps/server/src/components/web/useNumisData.ts), [WebGoalsPocketsSection.tsx](apps/server/src/components/web/WebGoalsPocketsSection.tsx), [WebCategoriesSection.tsx](apps/server/src/components/web/WebCategoriesSection.tsx): gestión completa de movimientos (incluyendo transferencias, edición y borrado), metas (crear, editar, archivar, aportar y retirar), bolsillos, categorías y cambio de contraseña en la pestaña **Cuenta**.
- **Pendientes de móvil cerrados (Parte D):**
  - Política de privacidad (`RNF-18`): [PrivacyPolicyContent.tsx](apps/mobile/src/features/legal/PrivacyPolicyContent.tsx), [/(auth)/privacidad.tsx](apps/mobile/src/app/(auth)/privacidad.tsx), enlace desde [/(auth)/registro.tsx](apps/mobile/src/app/(auth)/registro.tsx) y actualización de [ajustes/privacidad.tsx](apps/mobile/src/app/(app)/ajustes/privacidad.tsx).
  - Registro por voz (`HU-80`): botón de micrófono + vista **"Entendí: …"** con `useVoiceDraft()` en [QuickAddSheet.tsx](apps/mobile/src/features/transactions/QuickAddSheet.tsx).
  - Widget Android: intercambio de posición entre `🎤 Voz` y `★ Pasaje` en [RegistroWidget.tsx](apps/mobile/src/widget/RegistroWidget.tsx).
  - Limpieza de textos técnicos/internos en UI móvil y web (`[L]`, *"vista previa"*, *"demo"*, *"offline-first"*, *"Fase 7"*).

## 2. Mapa exacto de pantallas que hice/modifiqué y QUÉ debes conectar tú

| # | Pantalla / Vista | Ruta / Archivo exacto | Componente principal | Qué ya está listo en UI (y mocks) | QUÉ debe conectar el compañero (L) | Prioridad |
|---|---|---|---|---|---|---|
| 1 | Inicio (Home) + QR + Link App | `/` (`apps/server/src/app/page.tsx`) | `LandingPage`, `QrQuickLogin`, `AppLinkQrCard` | Hero, calculadora de redondeo, gráfica semanal, modal QR con 8 estados (mock) y tarjeta `AppLinkQrCard` con `APP_DOWNLOAD_URL` | Conectar `APP_DOWNLOAD_URL` real (APK/Store) y conectar el flujo real de sesión QR (ver Sección 3) | Alta |
| 2 | Login web + QR | `/login` (`apps/server/src/app/login/page.tsx`) | `WebLoginPage`, `QrQuickLogin` | Login real con `/api/v1/web/session` + pestaña `Con código QR` (mock) | Conectar la pestaña QR al endpoint de emparejamiento real | Alta |
| 3 | Registro web | `/registro` (`apps/server/src/app/registro/page.tsx`) | `WebSignupPage` | Formulario conectado a `POST /api/v1/auth/signup` + `PRIVACY_POLICY_VERSION` + auto-login en `/api/v1/web/session` | Verificar en `numis-dev` y agregar chequeo en vivo de `/auth/username-available` si se desea | Media |
| 4 | Recuperar contraseña | `/recuperar` (`apps/server/src/app/recuperar/page.tsx`) | `WebRecoverPage` | Conectado a `POST /api/v1/auth/recover` | Validar entrega de correo en `numis-dev` | Baja |
| 5 | Política de privacidad web | `/privacidad` (`apps/server/src/app/privacidad/page.tsx`) | `WebPrivacyPage` | Conectado a `@numis/shared` (`PRIVACY_POLICY_*`) | Listo (no requiere conexión) | — |
| 6 | Panel web (`HU-72`) | `/panel` (`apps/server/src/app/panel/page.tsx`) | `WebPanelPage`, `useNumisData`, `WebGoalsPocketsSection`, `WebCategoriesSection` | CRUD de movimientos, transferencias, metas (aportar/retirar), bolsillos, categorías y cambio de contraseña (`/api/v1/me/password`) | Probar en `numis-dev` que todos los cambios viajan por `/api/v1/web/changes` y sincronizan al celular | Alta |
| 7 | Privacidad móvil (`RNF-18`) | `/(auth)/privacidad`, `/(app)/ajustes/privacidad` | `PrivacyPolicyContent` | Texto legal real desde `@numis/shared` enlazado desde registro | Listo (solo validar en Expo Go / APK) | — |
| 8 | Voz en registro rápido (`HU-80`) | `QuickAddSheet.tsx` | `QuickAddSheet` + `useVoiceDraft` | Botón de micrófono + vista *"Entendí: …"* para dictado de teclado | Listo; en APK futura puede enchufarse reconocimiento nativo opcional | Media |
| 9 | Widget Android (`HU-43`) | `apps/mobile/src/widget/RegistroWidget.tsx` | `Layout` | `★ Pasaje` en primera fila y `🎤 Voz` en la fila de favoritos | Compilar nueva APK si se requiere actualizar widget instalado | Baja |

## 3. Integración específica del Inicio Rápido con QR → `@numis/mobile` → Confirmar antes de entrar
- **Contratos UI listos en [QrQuickLogin.tsx](apps/server/src/components/web/QrQuickLogin.tsx):**
  - `QrAuthState`: `'qr_ready' | 'scanning' | 'awaiting_confirmation' | 'confirmed' | 'expired' | 'cancelled' | 'error' | 'mobile_fallback'`
  - `QrSessionMetadata`: `{ verificationCode, deviceLabel, approximateTime, accountLabel }`
  - `QrQuickLoginProps`: `state`, `qrPayload`, `expiresLabel`, `metadata`, `confirmLoading`, `onConfirm`, `onCancel`, `onRefreshQr`, `onOpenApp`, `onFallbackLogin`.
- **Qué debe implementar el backend / `@numis/mobile`:**
  1. Generación y expiración (`TTL`) de un token efímero de emparejamiento QR en el servidor.
  2. Polling o SSE/WebSocket en web para transicionar `qr_ready` → `scanning` → `awaiting_confirmation`.
  3. **Confirmación obligatoria antes de entrar:** mostrar el código visual (`verificationCode`, ej. `A7 · 42`) tanto en la web como en `@numis/mobile` para evitar escaneos ajenos, y solo emitir la cookie `httpOnly` de `/api/v1/web/session` tras confirmación explícita.
  4. **Abrir la app y NO quedarse en el navegador:** configurar Universal Links (iOS) / App Links (Android) y manejar la ruta `numis://qr` en `@numis/mobile` (en Expo Go, probar transición al esquema de desarrollo).
  5. Redirección automática a `/panel` cuando `state === 'confirmed'`.

## 4. Lo que NO pude hacer (fuera de Parte D · diseño)
- [ ] **Backend del Login por QR:** *Motivo:* requiere endpoints efímeros, TTL en base de datos/Redis y emisión segura de cookies → *Acción de L:* implementar API de emparejamiento QR y conectar `QrQuickLoginProps`.
- [ ] **Universal Links / App Links y ruta `numis://qr` en `@numis/mobile`:** *Motivo:* configuración nativa y navegación/auth móvil → *Acción de L:* registrar la ruta receptora en `apps/mobile/src/app/` y los archivos `apple-app-site-association` / `assetlinks.json`.
- [ ] **URL final de descarga de la app (`APP_DOWNLOAD_URL`):** *Motivo:* pendiente de publicación/release oficial → *Acción de L:* actualizar la constante en `apps/server/src/app/page.tsx` con el link final de la APK/tienda.
- [ ] **Edición de `display_name` y `username` en `ajustes/perfil.tsx`:** *Motivo:* requiere endpoint/sync de perfil → *Acción de L:* si se habilita en v1.x, conectar el guardado en `useSession`/API.

## 5. Cómo probarlo localmente y checklist post-conexión
1. Levantar servidor local: `pnpm dev:server` → abrir `http://localhost:3000`.
2. Verificar `/`, `/login` (pestaña *Con código QR*), `/registro`, `/recuperar`, `/privacidad` y `/panel` (en modo claro y oscuro, escritorio y móvil).
3. En el modal QR de `/` o `/login`, usar el botón *"Probar confirmación"* para validar el estado `awaiting_confirmation` (*"Confirmar y entrar"* / *"Cancelar / No fui yo"*).
4. Post-conexión: escanear el QR real con cámara nativa de iPhone y Android, verificar apertura de `@numis/mobile` y confirmar que **no** entra a `/panel` hasta aprobar explícitamente.
