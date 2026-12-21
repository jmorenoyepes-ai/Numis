# 04 · Arquitectura

## Vista general

```mermaid
flowchart LR
  subgraph Celular["📱 App móvil (Expo)"]
    UI[Pantallas<br/>Expo Router] --> Repo[Repositorios<br/>Drizzle]
    Repo --> DB[(SQLite local<br/>fuente de verdad<br/>para la UI)]
    Sync[Motor de<br/>sincronización] --> DB
    Auth[Sesión<br/>SecureStore]
  end
  subgraph Server["☁️ apps/server (Next.js en Vercel)"]
    API[/api/v1/*<br/>Route Handlers + Zod/]
    Web[Páginas web<br/>(Fase 7)]
  end
  subgraph Supabase["🗄️ Supabase"]
    SA[Auth]
    PG[(Postgres + RLS)]
  end
  Sync -- "push / pull (HTTPS + JWT)" --> API
  Auth -- "login / refresh" --> SA
  API --> PG
  API --> SA
  Web --> API
```

**Regla de oro:** la interfaz **solo lee y escribe en SQLite**. Nunca llama a la API directamente para mostrar datos. El motor de sincronización es el único que habla con el servidor, en segundo plano.

## Stack

| Capa | Tecnología | Por qué |
|---|---|---|
| Lenguaje | **TypeScript estricto** en todo | Contratos compartidos entre app y API |
| Monorepo | **pnpm workspaces** + Turborepo | Un repo, tareas en paralelo y con caché |
| Móvil | **Expo** (SDK estable más reciente) + **Expo Router** | Navegación por archivos, funciona en Expo Go |
| BD local | **expo-sqlite** + **Drizzle ORM** | Migraciones tipadas; el mismo esquema y el mismo driver se prueban en Node con `node:sqlite` (sin módulos nativos) |
| Estado UI | **Zustand** (estado de sesión, bloqueo, preferencias) + consultas reactivas de Drizzle (`useLiveQuery`) | Sin caché duplicada: SQLite ya es la fuente |
| Formularios | react-hook-form + Zod | Validación compartida |
| Gráficas | **Victory Native** (Skia) | Rápido, compatible con Expo |
| Animación | Reanimated + Gesture Handler + expo-haptics | Interacciones a 60 fps |
| Seguridad | expo-local-authentication, expo-secure-store | Huella/PIN del sistema y tokens cifrados |
| Notificaciones | expo-notifications (solo **locales**) | Sin servidor de push |
| Red | @react-native-community/netinfo | Detectar cuándo vuelve el internet |
| API | **Next.js** (App Router, Route Handlers) | API ahora, web después, despliegue gratis en Vercel |
| Validación | **Zod** (en `packages/shared`) | Un esquema valida en la app y en el servidor |
| Base de datos | **Supabase Postgres** con RLS | Plan gratuito, autenticación incluida |
| Autenticación | **Supabase Auth** (correo + contraseña) | Recuperación de contraseña incluida |
| Pruebas | Vitest, Jest + RNTL, Maestro | Ver [14-pruebas](14-pruebas.md) |
| CI | GitHub Actions | Gratis en repos públicos y privados (con límite) |
| Builds | EAS Build (APK) | Plan gratuito |

## Estructura del monorepo

```
numis/
├── apps/
│   ├── mobile/                  # Expo (SDK 58: las rutas viven en src/app)
│   │   ├── src/
│   │   │   ├── app/             # Rutas (Expo Router)
│   │   │   │   ├── (auth)/      # bienvenida, registro, login, recuperar
│   │   │   │   ├── (onboarding)/ # desbloqueo, categorías, saldo inicial
│   │   │   │   ├── (app)/(tabs)/ # inicio, movimientos, reportes, metas
│   │   │   │   ├── (app)/registro.tsx    # registro rápido (modal)
│   │   │   │   ├── bolsillo/registro.tsx # modo bolsillo (sin desbloqueo)
│   │   │   │   └── bloqueo.tsx
│   │   │   ├── db/              # esquema Drizzle, migraciones, cliente
│   │   │   ├── repos/           # transacciones.ts, bolsillos.ts… (única puerta a la BD)
│   │   │   ├── sync/            # motor de sincronización
│   │   │   ├── features/        # lógica por módulo (metas, reportes, presupuestos…)
│   │   │   ├── ui/              # componentes del sistema de diseño
│   │   │   ├── theme/           # tokens (colores, tipografía, espacios)
│   │   │   ├── lib/             # auth, lock, notificaciones, formato de dinero
│   │   │   └── stores/          # Zustand
│   │   └── app.config.ts
│   └── server/                  # Next.js
│       ├── app/api/v1/          # endpoints
│       ├── app/(web)/           # páginas web (Fase 7)
│       ├── lib/                 # supabase admin, auth guard, errores
│       └── supabase/migrations/ # SQL de Postgres (Supabase CLI)
├── packages/
│   └── shared/
│       ├── src/schemas/         # Zod: entidades, payloads de sync, auth
│       ├── src/money.ts         # formato y parseo de COP
│       ├── src/calc/            # metas, reportes, disponible hoy, hormiga, recurrentes
│       └── src/dates.ts         # semanas (lunes), rangos de periodo
├── docs/                        # esta especificación
├── .github/workflows/ci.yml
├── CLAUDE.md
└── README.md
```

## Capas dentro de la app

```
Pantalla (app/)  →  hook de feature (src/features)  →  repositorio (src/repos)  →  Drizzle/SQLite
                                                       ↑
                                       motor de sync (src/sync) ↔ API
```
- Las pantallas **no** usan Drizzle directamente: siempre pasan por un repositorio.
- Cada repositorio, al escribir, pone `updated_at = ahora`, `sync_status = 'pending'` e incrementa `local_version` (ver [06-sincronizacion](06-sincronizacion.md)). Así ninguna pantalla puede "olvidar" marcar algo para sincronizar.
- Los **cálculos** (saldos por SQL; metas, promedios, disponible hoy en `packages/shared/calc`) son funciones puras y probadas, y la web reutiliza las mismas.
- **Cómo se refrescan las pantallas:** los hooks leen con `useLocalQuery` y escriben con `useLocalWrite` (`src/features/data`). Toda escritura sube un contador de versión y cada lectura se vuelve a ejecutar; no hay caché que se desactualice. Las lecturas devuelven `undefined` mientras abre la base: ahí la pantalla muestra esqueletos.
- **Hooks de la Fase 1** (`src/features/transactions/hooks.ts`): `useQuickAdd`, `useMovements`, `useMovement`, `useMovementActions`, `useHome`, `usePockets`, `useCategories` y `useOnboarding`.
- **Hooks de la Fase 3:**
  - Reportes (`src/features/reports/hooks.ts`): `useReport(period, date, pocketId?)`, con `previousPeriod` y `nextPeriod` para deslizar.
  - Metas (`src/features/goals/hooks.ts`): `useGoals`, `useGoal` y `useGoalActions`. `deposit` devuelve `completed: true` cuando ese aporte cumple la meta, para mostrar la celebración. Archivar o borrar una meta con plata lanza `GOAL_HAS_MONEY`; retirar más de lo ahorrado lanza `NOT_ENOUGH_MONEY`.
- **Avisos de metas** (RF-NOTIF-03): son notificaciones locales, programadas en el celular, así que llegan sin internet.
  - `useLocalNotifications(onOpen)` (`src/features/notifications/hooks.ts`) se monta una vez en el layout raíz, junto a `startSync`. Después de cada cambio vuelve a calcular el aviso "falta una semana" (7 días antes, 9:00 a. m.) y el de "se venció" (el día siguiente al plazo, 9:00 a. m.), y solo reprograma si algo cambió.
  - El permiso se pide al crear una meta con fecha, no al abrir la app.
  - "Meta cumplida" se celebra dentro de la app en el momento del aporte, no con una notificación: el usuario ya está mirando la pantalla.
- **Hooks de la Fase 4:**
  - Favoritos (`src/features/favorites/hooks.ts`): `useFavorites` con `register(id)` (un toque y listo, con deshacer), `create`, `update`, `reorder` y `remove`. Un favorito cuya categoría o bolsillo se archivó queda con `usable: false`.
  - Rachas y recordatorio (`src/features/notifications/hooks.ts`): `useHabit` (racha de Inicio) y `useNotificationPrefs` (cada aviso se prende o apaga por separado, y la hora del recordatorio).
  - Modo bolsillo (`src/features/pocketMode/hooks.ts`): `usePocketMode(type)` para la pantalla `bolsillo/registro` y `usePrivacySettings` (modo bolsillo y ocultar montos).
  - Acciones rápidas (`src/features/shortcuts/hooks.ts`): `useQuickActions(onOpen)` se monta en el layout raíz y `useWidgetState` da los datos del widget.
- **Accesos directos** (acción rápida, widget o recordatorio) abren `/bolsillo/registro?type=expense|income` o `?favorite=<id>`. Esa pantalla lee los parámetros con `parseEntry` y decide con `entryTarget(estado del bloqueo, modo bolsillo)`:
  - Desbloqueada: registro rápido normal.
  - Bloqueada con modo bolsillo: registra sin huella y no muestra ningún monto existente.
  - Bloqueada sin modo bolsillo: pide desbloquear primero.
- **Hooks de la Fase 5** (`src/features/smart/hooks.ts`):
  - Presupuestos: `useBudgets` (progreso con `level`: `ok`, `warning` desde el 80 % y `over` desde el 100 %, el más cercano a su límite primero) y `useBudgetActions` (`set(categoryId, period, amount)` crea o edita, `remove`).
  - `useAntExpenses` (gastos hormiga de la semana, con el texto para Inicio) y `useAvailableToday` ("Disponible hoy $ X" o "Hoy ya te pasaste $ X").
  - `useSmartPrefs`: umbral hormiga y redondeo (modo, paso y meta). Se sincronizan entre celulares en `prefs`.
  - Recurrentes: `useRecurring` (cada regla con su próxima fecha), `useRecurringActions` (`create`, `update`, `pause`, `resume`, `remove`) y `usePendingConfirmations` (`confirm(id, monto?)` y `dismiss`).
  - Después de un gasto, `useQuickAdd().save` también revisa el presupuesto: si cruza el 80 % o el 100 %, manda una notificación. Además devuelve `roundup`, la propuesta de redondeo en modo "preguntar"; se acepta con `useRoundup().send`. En modo automático el aporte se hace solo, y "Deshacer" quita el gasto y el redondeo.
- **Lógica siempre activa** en el layout raíz: `useRecurringRunner` (genera los recurrentes al abrir, al volver a la app y después de cada sync), `useLocalNotifications` y `useQuickActions`.
- **Widget de Android:** la lógica está lista (`widgetState`: dos botones y hasta 4 favoritos, nunca saldos). La parte nativa se hace cuando armemos el APK de desarrollo (EAS), porque no se puede probar en Expo Go.
- **Fase 9 (mejoras de la presentación):**
  - **Pregúntale a Numis** (HU-90): asistente **sin IA**, gratis y sin internet. `parseQuestion` (`shared/assistant`) reconoce la pregunta con reglas (palabras clave, periodo, categoría, bolsillo o meta) y `answerQuestion` (`src/features/assistant`) responde leyendo SQLite con los mismos cálculos de reportes, metas, presupuestos, disponible hoy y hormiga. Respeta "ocultar montos". Se abre desde el botón de chat en Inicio (`/asistente`).
  - **Avisos por correo** (HU-91): los envía el **servidor** (no el celular), al recibir por sync o por la web un ingreso o un movimiento de un recurrente, y un cron diario avisa los recurrentes de mañana. Correo por SMTP con `nodemailer` (la librería que envía): el proveedor puede ser Gmail (`numis.app.co@gmail.com` con contraseña de aplicación, unos 500 al día) o Brevo (SMTP gratis, 300 al día, mejor entrega a bandejas de entrada); cambiar de uno a otro es solo cambiar las variables `SMTP_*`. Sin variables SMTP no se envía nada y todo sigue funcionando. Se apagan en Ajustes › Notificaciones.
  - **Excepciones en línea:** casi todo funciona sin internet, salvo lo que por naturaleza necesita al servidor: iniciar sesión, la foto de perfil, **conectar un banco** (HU-92) y **vincular la web con el QR** (HU-93, `src/features/linkDevice`: solo le dice al servidor qué navegador puede entrar; no cambia datos locales). `src/features/bank/service.ts` sincroniza primero (para que el bolsillo nuevo exista en el servidor), pide el código y lo confirma; la conexión vuelve al celular por el pull normal. Sin internet el bolsillo se crea igual y se conecta después.

## Funciones y Expo Go

marlon777-design (diseño) usa **iPhone** y no puede instalar el APK; los builds de desarrollo para iOS requieren una cuenta de Apple paga. Por eso:

| Función | Expo Go (iPhone y Android) | APK / dev build (Android) |
|---|---|---|
| SQLite, Drizzle, huella/PIN, SecureStore, notificaciones locales, gráficas, háptica | ✅ | ✅ |
| Cifrado SQLCipher | ❌ (sin cifrar en desarrollo) | ✅ |
| Acciones rápidas del ícono | ❌ | ✅ |
| Widget de Android | ❌ | ✅ |
| Reconocimiento de voz | ❌ | ✅ |

Las funciones que requieren módulos nativos se envuelven con un chequeo (`isExpoGo` o `Platform.OS`) para que la app **nunca falle** en Expo Go; simplemente se ocultan.

### APK de desarrollo (Android)
Es una "Expo Go propia": trae los módulos nativos de Numis (acciones rápidas, widget, selector de fotos, hoja de compartir y SQLCipher) y carga el código desde el computador, con recarga en vivo. Se compila en la nube con **EAS**, así que no hace falta Android Studio.
- **Regla:** cuando se agrega un módulo nativo, la APK hay que compilarla de nuevo. Mientras tanto el código lo protege con un chequeo (`requireOptionalNativeModule` o `TurboModuleRegistry.get`) para que una APK vieja no se rompa. Ejemplos: `src/widget/bridge.ts` y `src/lib/profilePhoto.ts`.
- **Entrada:** `apps/mobile/index.ts` registra la tarea del widget de Android antes de arrancar Expo Router, porque Android puede pedir dibujar el widget con la app cerrada.
- **Configuración:** `apps/mobile/eas.json` tiene tres perfiles, todos con Node 26 y pnpm 9.15.9:
  - `development`: APK con cliente de desarrollo.
  - `preview`: APK para probar sin el computador.
  - `production`: la APK firmada de la Fase 6.
- **Paquete de Android:** `co.numis.app`. No se puede cambiar después de publicar en una tienda.
- **Compilar** (desde `apps/mobile`, con sesión iniciada en `eas login`):
  ```bash
  pnpm build:apk-dev   # tarda unos 15 min en la nube; al final da un enlace y un QR para instalar el APK
  ```
  Solo hay que volver a compilar cuando cambian los módulos nativos (una librería nueva en `package.json` o en `plugins` de `app.json`). Los cambios de código no lo necesitan.
- **Usar:** `pnpm start:dev-client` en el computador y abrir **Numis** en el celular, conectado a la misma red Wi-Fi.
- El APK lee `EXPO_PUBLIC_*` de `apps/mobile/.env.local` al cargar el código desde el computador. Los perfiles `preview` y `production` las necesitan como variables de entorno en EAS.

## Ambientes

| Ambiente | Móvil | API | BD |
|---|---|---|---|
| Local | Expo Go / dev build | `next dev` en la red local | Proyecto Supabase **dev** (gratis) |
| Pruebas (hasta la v1.0) | APK de desarrollo / Expo Go | **Vercel** (proyecto `numis`, rama `main`) | Proyecto Supabase **dev** |
| Producción (v1.0) | APK (EAS) | Vercel | Proyecto Supabase **prod** (gratis) |

### Despliegue de la API en Vercel
- Proyecto `numis` en la cuenta Hobby de jmorenoyepes, importado desde GitHub. Dirección: **https://numis-drab.vercel.app** (API en `/api/v1`). **Root Directory** `apps/server`, preset Next.js. Cada push a `main` despliega solo; cada PR tiene su vista previa.
- Variables (Production y Preview):
  - `ENABLE_EXPERIMENTAL_COREPACK=1` para que Vercel use el pnpm 9.15.9 de `packageManager` (con el lockfile 9.0 podría escoger pnpm 10, y `engine-strict` lo rechaza).
  - `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`: las del proyecto de Supabase `numis-dev`, que **desde la v1.0 es también producción** (el plan gratis no permitía un segundo proyecto). Antes del lanzamiento se borró por completo y se rehízo con todas las migraciones.
  - Las claves las escribe solo la persona dueña de la cuenta en el panel de Vercel; nunca van en el repo ni en el chat.
- Node: Vercel toma `engines.node` (26.x) del `package.json`.
- Comprobar: `https://numis-drab.vercel.app/api/v1/health` responde `{ "ok": true }`.
- Con la API en Vercel, el celular usa `EXPO_PUBLIC_API_URL=https://numis-drab.vercel.app` (sin `/api/v1`) y ya no hace falta prender `pnpm dev:server` ni estar en la misma red que el PC para la API. Metro (Expo) sigue corriendo en el PC mientras se desarrolla.

> El plan gratis de Supabase **pausa** proyectos con 7 días sin actividad. Se reactivan desde el panel; tenerlo en cuenta en pausas largas.

Variables de entorno: ver plantillas `.env.example` en cada app (se crean en el Sprint 0). La `SUPABASE_SERVICE_ROLE_KEY` solo vive en `apps/server` y en Vercel, nunca en la app.

## Decisiones de arquitectura (ADR)
| # | Decisión | Alternativa descartada | Razón |
|---|---|---|---|
| ADR-01 | Next.js + TypeScript para la API | Express + JavaScript | Tipos compartidos y web incluida |
| ADR-02 | Monorepo único | 3 repositorios | Cambios de contrato en un solo PR |
| ADR-03 | Sincronización propia (push/pull) | PowerSync, ElectricSQL, WatermelonDB sync | Objetivo de aprendizaje; el dominio es simple (un usuario, sin colaboración) |
| ADR-04 | Saldos y progreso de metas **calculados** | Guardar `balance` en bolsillos | Un campo de saldo editado en dos celulares se descuadra; una suma de movimientos no |
| ADR-05 | Conflictos: gana la edición más reciente por registro | Fusión por campo, CRDT | Suficiente para un solo dueño de los datos; fácil de explicar |
| ADR-06 | Auth con Supabase, datos por la API propia | Usar PostgREST de Supabase directo | Aprender a construir la API; control del contrato de sync |
| ADR-07 | Dinero en enteros (pesos) | `NUMERIC`/`float` | Sin errores de redondeo; COP no usa centavos en la práctica |
| ADR-08 | IDs UUID v7 generados en el cliente | IDs autoincrementales del servidor | Se puede crear sin internet; v7 es ordenable por tiempo |
| ADR-09 | Notificaciones solo locales | Push con servidor | Funcionan offline y cuestan $ 0 |
| ADR-10 | Versiones fijadas con `.nvmrc`, `engines`, `packageManager`, `engine-strict` y `pnpm-lock.yaml` | Docker para el desarrollo | Expo Go necesita que Metro sea visible en la red Wi-Fi para el celular; dentro de Docker en Windows eso se complica y es lento. Docker se usará solo si se adopta Supabase local (su CLI lo requiere) |
