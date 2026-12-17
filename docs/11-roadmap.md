# 11 · Roadmap

No hay fecha de entrega y el equipo tiene bastante tiempo al día. Por eso se trabaja en **sprints de 1 semana**, cada uno con una demo funcionando al final. Cada fase termina en algo **usable**, no en "partes sueltas".

> Regla SDD: **ninguna historia se programa sin que su especificación esté en `docs/` y aprobada por los dos.** Si al programar algo cambia, primero se actualiza el documento (en el mismo PR).

| Fase | Sprints | Resultado al final |
|---|---|---|
| **0 · Cimientos** | S0 | Monorepo andando, app "hola mundo" en los dos celulares, API desplegada, CI verde |
| **1 · MVP local** | S1–S3 | App usable **solo en el celular**: registro/login, bloqueo, bolsillos, categorías, registro rápido, lista, Inicio, tema |
| **2 · Sincronización** | S4–S5 | Datos respaldados y en varios dispositivos |
| **3 · Reportes y metas** | S6–S7 | Reportes día/semana/mes, metas con plan de ahorro |
| **4 · Más rápido** | S8–S9 | Favoritos, acciones rápidas, modo bolsillo, widget, recordatorios, rachas |
| **5 · Inteligencia financiera** | S10–S11 | Presupuestos, hormiga, disponible hoy, redondeo, recurrentes |
| **6 · Entrega v1.0** | S12 | Exportar, eliminar cuenta, cifrado, pulido, **APK v1.0** |
| **7 · Web** | S13–S15 | Panel web en Next |
| **8 · Extras e IA** | S16+ | Voz, servidor MCP de Numis, asistente con RAG |

## Fase 0 · Sprint 0 — Cimientos
| Tarea | Quién |
|---|---|
| Crear el repo en GitHub, ramas protegidas, plantilla de PR, tablero de GitHub Projects con las historias | L |
| Monorepo pnpm + Turborepo, `packages/shared` con Zod y Vitest | L |
| `apps/server` (Next) con `/api/v1/health`, desplegado en Vercel | L |
| Proyectos Supabase `dev` y `prod`, primera migración (tablas + RLS + trigger de versión) | L |
| CI en GitHub Actions: lint, typecheck, pruebas | L |
| `apps/mobile` con Expo Router, fuentes, **tokens de tema** (claro/oscuro), componentes base: `Button`, `Text`, `Card`, `Chip`, `AmountText`, `Sheet`, `Toast` | D |
| Wireframes en alta (Figma gratis) de: registro rápido, Inicio, bloqueo y onboarding | D |
| Probar Expo Go en iPhone y Android; primer APK de desarrollo con EAS | D + L |
| **Juntos:** revisar y aprobar `05-modelo-de-datos` y `06-sincronizacion` | D + L |

## Fase 1 · MVP local (S1–S3)
- **S1:** esquema Drizzle + migraciones locales + repositorios (L) · pantallas de bienvenida, registro, login y recuperar (D) · endpoints `signup`, `login`, `username-available`, `recover` (L).
- **S2:** sesión en SecureStore, bloqueo con huella/PIN y rebloqueo (L) · onboarding y pantalla de bloqueo (D) · bolsillos y categorías: repos (L) y pantallas (D).
- **S3:** **registro rápido** con teclado propio (D, con háptica y aviso de deshacer) · lista de movimientos, editar/borrar, transferencias (D + L) · Inicio con saldos calculados (D) · tema claro/oscuro (D) · cálculos de saldo con pruebas (L).
- **Demo:** anotar gastos en modo avión, ver saldo, cerrar y abrir con la huella.

## Fase 2 · Sincronización (S4–S5)
- `/sync/push` y `/sync/pull` con pruebas de integración (L).
- Motor de sync en el celular: disparadores, mutex, reintentos, aplicar cambios (L).
- Indicador de pendientes, pantalla de estado de sincronización, primer pull con progreso, cerrar sesión seguro (D).
- Los **8 casos de prueba** de [06-sincronizacion](06-sincronizacion.md) en verde.
- **Demo:** gasto en el Android sin internet → aparece en el iPhone al volver la red.

## Fase 3 · Reportes y metas (S6–S7)
- Cálculos de reportes y metas en `shared` con pruebas (L).
- Pantallas de reportes con gráficas (D).
- Metas: creación, aporte/retiro, plan, vencida/cumplida, celebración (D + L).
- Notificaciones locales de metas (L).

## Fase 4 · Más rápido (S8–S9)
- Favoritos (D + L) · acciones rápidas del ícono (L) · modo bolsillo (L: ruta aislada, D: interfaz) · widget Android (L) · recordatorio diario y rachas (L + D) · ocultar contenido en segundo plano y ocultar montos (D).

## Fase 5 · Inteligencia financiera (S10–S11)
- Recurrentes con ids deterministas (L) · presupuestos y avisos (L + D) · hormiga (L + D) · disponible hoy (L + D) · redondeo (D + L).

## Fase 6 · Entrega v1.0 (S12)
- **Antes de empezar:** cerrar los ajustes de la prueba en el celular ([17-revision-prueba-celular](17-revision-prueba-celular.md)). L: foto de perfil (RF-SET-02) y widget Android (RF-FAST-03) en una APK de desarrollo nueva. D: teclado propio en todos los montos, fondos opacos, desplazamiento, títulos, selector de fechas, ojito global y el resto de su lista.
- SQLCipher en el APK, exportar CSV (en el celular, sin internet, con la hoja de compartir del sistema), foto de perfil sincronizada entre celulares, eliminar cuenta, cambiar contraseña, política de privacidad.
  - **Hecho (L):** foto de perfil sincronizada entre celulares (Supabase Storage, bucket privado `avatars`; migración `20261217100000_bucket_fotos.sql`, ya ejecutada en numis-dev).
  - **Hecho (L):** exportar CSV (HU-60), eliminar cuenta (HU-61) y cambiar contraseña (HU-62), con API, hooks y pruebas; conectados a las pantallas de D.
  - **Hecho (L):** SQLCipher (RNF-10) con migración de la base sin cifrar; entra en la APK de desarrollo nueva.
  - **Hecho (L):** política de privacidad (RNF-18): texto y versión en `shared/legal`, el registro exige la versión vigente y el servidor guarda el consentimiento. **Falta (D):** pantalla para leerla (enlace desde la casilla del registro y desde Ajustes › Privacidad).
  - **Hecho (L):** aviso "¡Cumpliste tu meta!" (RF-NOTIF-03, faltaba) y "Disponible hoy" corregido: las metas apartan solo la parte de este mes y, si el plan no cabe en el saldo, se dice así en vez de "te pasaste" (docs/05).
- Pasada de `break-ui` en todas las pantallas, pruebas E2E con Maestro, revisión de accesibilidad.
- **APK firmada v1.0** publicada como *Release* en GitHub.

## Fase 7 · Web (S13–S15)
- Endpoints REST para la web, login, panel de reportes (reutiliza `shared/calc`), gestión y exportar. Diseño web con la skill `design-taste-frontend`.
  - **Hecho (D):** landing, login y panel con datos de ejemplo (#47).
  - **Hecho (L):** sesión web con cookies httpOnly, `GET /web/data` y `POST /web/changes` (docs/07); el login y el panel usan los datos reales; sin sesión se ve la demo.
  - **Falta:** gestionar categorías, bolsillos y metas desde la web (HU-72; la API ya lo permite, falta la pantalla de D).

## Fase 8 · Extras e IA (S16+)
- Registro por voz con parser de expresiones colombianas.
  - **Hecho (L):** parser de voz `parseSpokenMovement` en `shared` y `voiceDraft`/`useVoiceDraft` en el celular (docs/15 › B3). **Falta (D):** botón de micrófono y pantalla de confirmación.
  - **Hecho (L):** voz sin abrir la app: botón 🎤 en el widget, acción rápida "Registrar por voz", enlace `numis://bolsillo/voz?texto=…` y pantalla funcional `bolsillo/voz` (guarda de una con Deshacer). Necesita una APK nueva (módulo nativo de voz).
- Servidor **MCP de Numis** y asistente con **RAG** (ver [15-ia-y-aprendizaje](15-ia-y-aprendizaje.md)).
  - **Hecho (L):** servidor MCP `apps/mcp` (HU-81) con `resumen_periodo`, `buscar_movimientos`, `estado_metas` y `saldos`; tokens personales en la API (`/web/tokens`, `/mcp/data`) y migración `20261218100000_tokens_personales.sql`. **Falta (D):** pantalla "Conectar con Claude" en la web para crear, copiar y revocar tokens. **Falta (L):** RAG "Pregúntale a Numis" (HU-82).

## Ritual semanal
- **Lunes (30 min):** planear el sprint. Mover historias a "Por hacer", dividir en tareas de máximo 1 día.
- **Diario (10 min, por chat):** qué hice, qué haré, qué me bloquea.
- **Viernes (45 min):** demo en los dos celulares + retro (qué funcionó, qué cambiar) + actualizar `docs/` si algo cambió.

## Backlog registrado (pendientes de L y etapas futuras)
- **Fase 3–5 · Lógica / Datos (L):**
  - Notificaciones al dispositivo: revisar permisos del sistema, canales Android y programación local/push en `src/lib/notifications.ts` (fuera del alcance de Expo Go en push remotas).
  - Modo automático de redondeo: depurar la lógica de cálculo/disparo automático en `src/features/smart/` y repositorios.
  - Gastos hormiga configurables: exponer umbral manual en `deviceSettings` / `shared/calc`.
  - Edición de recurrentes (nombre y monto) en `useRecurringActions` / `src/repos/recurring.ts`.
  - Categoría "Otros" editable en repositorios/seed si se requiere desbloquear edición desde `src/repos/categories.ts`.
- **Fase 6 · Entrega v1.0 (L + D):**
  - Foto de perfil: conectar selector (`expo-image-picker`) y guardado en SQLite/Supabase (`ajustes/perfil.tsx`).
  - Exportación de datos: CSV en v1.0 (L); formatos Excel/PDF quedan agendados para etapas posteriores.
- **Fase 6 / Nativo fuera de Expo Go (L):**
  - Widget de registro rápido en pantalla de inicio (requiere build nativo fuera de Expo Go).
