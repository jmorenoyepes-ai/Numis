# 18 · Guía del proyecto: qué es Numis, cómo se hizo y cómo funciona

> **Versión 1.0 (21 dic 2026).** Numis está lanzada: APK normal 1.0.0, web en https://numis-drab.vercel.app y base de producción limpia.

Esta guía explica Numis de principio a fin para alguien que no estuvo en el desarrollo:
- qué es y qué lenguajes y tecnologías usa;
- en qué orden se construyó;
- cómo funciona cada parte por dentro;
- cómo se conectan las piezas.

Para el detalle de cada tema, cada sección enlaza al documento de `docs/` que lo especifica.

---

## 1. Qué es Numis

Numis es una **app de finanzas personales para el celular**. Sirve para registrar gastos e ingresos en segundos, ver en qué se va la plata, manejar bolsillos (efectivo, Nequi, cuentas) y ahorrar para metas. Tiene además una **web** para ver reportes en el computador.

La idea central es que es **offline-first**: todo funciona sin internet. Los datos viven en el celular y se sincronizan con la nube cuando hay señal, así se pueden usar dos celulares (o el celular y la web) con la misma cuenta.

**Equipo:**

| Persona | Rol | Se encarga de |
|---|---|---|
| jmorenoyepes-ai | **L** (lógica) | Base de datos, sincronización, API, cálculos, pruebas, despliegue. Usa Android y Windows. |
| marlon777-design | **D** (diseño) | Pantallas, componentes, colores, animaciones, la web. Usa iPhone con Expo Go. |

El reparto completo está en [12-reparto-de-trabajo](12-reparto-de-trabajo.md).

---

## 2. Lenguajes

| Lenguaje | Dónde se usa |
|---|---|
| **TypeScript** (modo estricto, sin `any`) | Todo el código: app, API, web y cálculos compartidos. Un solo lenguaje para que la app y el servidor compartan tipos y validaciones. |
| **TSX / JSX** | Las pantallas de React Native (celular) y de React (web). |
| **SQL** | Base de datos: tablas, permisos (RLS) y funciones de sincronización en Postgres (Supabase), y SQLite en el celular. |
| **CSS** | Estilos de la web (`apps/server/src/app/globals.css`). |
| **Markdown** | Toda la documentación (`docs/`). |
| **JSON / YAML** | Configuración: `app.json` (Expo), `eas.json` (compilación), el CI de GitHub. |

---

## 3. Tecnologías y herramientas, por capa

### El celular (`apps/mobile`)

| Tecnología | Para qué |
|---|---|
| **Expo SDK 58** + **React Native 0.88** | La app para Android e iPhone con un solo código. Funciona en **Expo Go** (el iPhone de Marlon) y en una **APK de desarrollo** (Android). |
| **Expo Router** | Navegación por archivos: cada archivo en `src/app/` es una pantalla. |
| **expo-sqlite** + **Drizzle ORM** | La base de datos local del celular, tipada. Es la fuente de verdad de la interfaz. |
| **SQLCipher** (en la APK) | Cifra la base local del celular (RNF-10). |
| **expo-secure-store** | Guarda los tokens de sesión cifrados por el sistema. |
| **expo-local-authentication** | Bloqueo con huella o con el PIN del celular. |
| **Zustand** | Estado pequeño de la interfaz (sesión, bloqueo, preferencias). |
| **react-native-reanimated** + **gesture-handler** | Animaciones y gestos (hojas que se deslizan). |
| **react-native-svg** | Logo y gráficas de reportes. |
| **expo-notifications** | Avisos locales: recordatorio diario, metas, presupuestos. |
| **expo-quick-actions** | Accesos al mantener presionado el ícono ("Nuevo gasto", "Registrar por voz"). |
| **react-native-android-widget** | El widget de la pantalla de inicio de Android. |
| **expo-speech-recognition** | Reconocimiento de voz en español de Colombia (solo en la APK). |
| **expo-image-picker**, **expo-image** | Foto de perfil. |
| **expo-file-system** + **expo-sharing** | Exportar movimientos a CSV. |
| **expo-network** | Saber si hay internet para sincronizar. |
| **expo-haptics** | Vibraciones cortas al guardar. |
| **phosphor-react-native** | Íconos. |
| **Fuentes de Google** (Fraunces, Figtree, Plus Jakarta Sans) | Tipografía del sistema de diseño Terracota. |
| **@supabase/supabase-js** | Iniciar sesión con Supabase Auth. |

### El servidor y la web (`apps/server`)

| Tecnología | Para qué |
|---|---|
| **Next.js 16** (App Router) | La **API** (`/api/v1/...`) y la **web** (landing, login y panel) en un solo proyecto. |
| **Vercel** | Hospeda la API y la web: https://numis-drab.vercel.app. Se despliega solo al fusionar en `main`. |
| **@supabase/supabase-js** | Hablar con la base de datos y con Auth usando la clave secreta (solo en el servidor). |
| **Zod** | Valida todo lo que llega a la API. |

### La nube (Supabase)

| Pieza | Para qué |
|---|---|
| **Supabase Auth** | Cuentas: registro, login, recuperar y cambiar contraseña. |
| **Postgres** | Copia en la nube de los datos de cada usuario. |
| **RLS** (Row Level Security) | Cada usuario solo puede tocar sus propias filas, aunque alguien saltara la API. |
| **Funciones SQL** (`sync_push`, `sync_pull`) | Reglas de sincronización dentro de la base. |
| **Storage** (bucket `avatars`) | Fotos de perfil, privadas. |
| Proyecto **numis-dev** | Es la base de **producción** desde la v1.0: el plan gratis no dejó crear un segundo proyecto. Se borró por completo y se rehízo con todas las migraciones el 21 dic. Las pruebas automáticas usan PGlite y no la tocan. |

### Código compartido (`packages/shared`)

Funciones puras, sin internet ni base de datos, que usan **igual** el celular, la API y la web:
- **dinero** (`formatCOP`);
- **fechas** y periodos;
- **IDs** (UUID v7);
- **esquemas Zod** de todas las tablas;
- **cálculos** (`calc/`): saldos, reportes, metas, presupuestos, recurrentes, hábitos, "disponible hoy", gastos hormiga, redondeo y CSV;
- **el parser de voz** (`voice/`).

### Herramientas de trabajo

| Herramienta | Para qué |
|---|---|
| **pnpm 9** (workspaces) + **Turborepo** | Un solo repositorio (monorepo) con la app, el servidor y lo compartido. Turbo corre las tareas en paralelo y con caché. |
| **Node 26** | Versión fija (`.nvmrc`). Con otra versión `pnpm install` falla a propósito. |
| **Vitest** | Pruebas automáticas (≈385). Las del celular usan `node:sqlite` con el mismo driver de Drizzle. |
| **PGlite** | Postgres que corre dentro de las pruebas, para probar las migraciones SQL sin internet. |
| **ESLint** + **Prettier** | Revisan y ordenan el código. |
| **GitHub** | Repositorio, pull requests (PR) y revisión entre los dos. |
| **GitHub Actions** (CI) | En cada PR corre lint, tipos, pruebas y el build del servidor. |
| **EAS Build** (Expo) | Compila las APK en la nube de Expo. |
| **Claude Code** | Asistente de programación con el que se escribió la especificación y el código, siguiendo `CLAUDE.md` y las skills de diseño. Es una herramienta de desarrollo; **no** forma parte de la app. |

---

## 4. Cómo está organizado el repositorio

```
Numis/
├── apps/
│   ├── mobile/          App Expo
│   │   └── src/
│   │       ├── app/        Pantallas (Expo Router)          ← D
│   │       ├── ui/         Componentes visuales              ← D
│   │       ├── theme/      Colores, tipografía, espacios     ← D
│   │       ├── db/         Esquema SQLite (Drizzle) y migraciones
│   │       ├── repos/      Única puerta para escribir en SQLite
│   │       ├── features/   Lógica por función (servicio + hook + pruebas)
│   │       ├── sync/       Motor de sincronización
│   │       ├── lib/        Envoltorios de módulos nativos (voz, avisos…)
│   │       └── widget/     Widget de Android
│   └── server/          Next.js: API + web
│       ├── src/app/api/v1/   Rutas de la API
│       ├── src/features/     Lógica de cada ruta (con pruebas)
│       └── supabase/         Migraciones SQL y sus pruebas
├── packages/shared/     Cálculos, esquemas, dinero, fechas, voz
├── docs/                La especificación (fuente de verdad)
└── CLAUDE.md            Reglas del proyecto
```

---

## 5. Cómo se conecta todo

```mermaid
flowchart LR
  subgraph Cel["📱 Celular"]
    P[Pantallas] --> R[Repositorios]
    R --> S[(SQLite cifrado)]
    M[Motor de sync] --> S
    W[Widget / voz / atajos] --> P
  end
  subgraph V["☁️ Vercel"]
    API["/api/v1"]
    WEB[Web: landing, login, panel]
  end
  subgraph SB["🗄️ Supabase"]
    AUTH[Auth]
    PG[(Postgres + RLS)]
    ST[Storage fotos]
  end
  M -- "push / pull con token" --> API
  WEB -- "cookies httpOnly" --> API
  API --> AUTH
  API --> PG
  API --> ST
```

1. **Las pantallas solo hablan con SQLite.** Nunca esperan a internet: guardar un gasto es instantáneo.
2. **Los repositorios** (`src/repos/`) son la única forma de escribir. Cada escritura pone la hora (`updated_at`), marca la fila como **pendiente** y sube su versión local.
3. **El motor de sincronización** (`src/sync/`), cuando hay internet, **sube** lo pendiente (`POST /sync/push`) y **baja** lo nuevo de otros dispositivos (`GET /sync/pull`) con un cursor numérico.
4. **La API** valida con Zod, toma el usuario del token (nunca del cuerpo) y guarda en Postgres con las funciones `sync_push`/`sync_pull`.
5. **Conflictos:** si dos dispositivos editan lo mismo, gana la edición más reciente (`updated_at`).
6. **Nunca se borra de verdad:** se marca `deleted_at`, así el borrado también viaja a los demás dispositivos.
7. **La web** inicia sesión con cookies `httpOnly` (ningún script puede leer el token). Lee con el mismo `sync_pull` y escribe con el mismo `sync_push`: lo que haces en la web aparece en el celular en la siguiente sincronización.

Detalle: [04-arquitectura](04-arquitectura.md), [06-sincronizacion](06-sincronizacion.md) y [07-api](07-api.md).

---

## 6. Paso a paso: en qué orden se construyó

El método fue **SDD** (desarrollo guiado por especificaciones): primero se escribe en `docs/` qué debe hacer cada función (historias `HU-xx` y requisitos `RF-xx`), y después se programa contra eso, con pruebas que salen de los criterios de aceptación. Cada bloque de trabajo es una rama y un PR hacia `main`.

### Sprint 0 · Especificación y bases (15 dic)
1. **Especificación completa** en `docs/`: visión, requisitos, historias, arquitectura, datos, sincronización, API, seguridad, pantallas, sistema de diseño, roadmap, convenciones y pruebas.
2. **Monorepo** con pnpm + Turborepo y versiones fijas.
3. **`packages/shared`:** dinero en pesos enteros, fechas, IDs y esquemas Zod.
4. **API base** en Next.js (`/api/v1/health`, formato de errores, lectura del token).
5. **Base de datos en Supabase:** esquema inicial con RLS y `server_version` (el número que ordena la sincronización).
6. **CI** en GitHub Actions.
7. **(D)** Base de Expo, paleta **Terracota**, fuentes y primeros componentes.

### Fase 1 · Cuenta, base local y movimientos (15–16 dic)
- **Cuenta:** registro, login, usuario disponible y recuperar contraseña (Supabase Auth a través de la API).
- **Base local** del celular con Drizzle, los repositorios y el cálculo de saldos (los saldos **siempre se calculan**, nunca se guardan).
- **Sesión segura** en SecureStore y **bloqueo** con huella o PIN.
- **Movimientos:** registro rápido, lista por días, edición, bolsillos y onboarding con categorías sugeridas.
- **(D)** Pantallas de bienvenida, registro, login y recuperar.

### Fase 2 · Sincronización (16 dic)
- Motor **offline-first**: push y pull, cursor, reintentos y una prueba con 2.000 filas.
- Cierre de sesión seguro, que no pierde lo pendiente.

### Fase 3–4 · Reportes, metas y rapidez (16 dic)
- **Reportes** por día, semana y mes, comparación con el periodo anterior y torta por categoría.
- **Metas** con aportes y retiros, plan de ahorro por día, semana o mes, y avisos.
- **Más rápido:** favoritos, **modo bolsillo** (registrar con la app bloqueada sin ver saldos), recordatorio diario, rachas y acciones rápidas del ícono.
- Primera **APK de desarrollo** con EAS.
- **(D)** Pantallas de reportes, metas, favoritos, modo bolsillo y rachas, y rediseños.

### Fase 5 · Inteligencia financiera (16 dic)
- **Presupuestos** por categoría, **recurrentes** (arriendo, Netflix…), **redondeo** al ahorro, **gastos hormiga** y **"Disponible hoy"**.
- Todo como funciones puras en `shared/calc` con pruebas.

### Fase 6 · Ajustes y privacidad (17 dic)
- **Foto de perfil** sincronizada entre celulares (Storage privado).
- **Widget de Android** con botones de registro.
- **Exportar a CSV**, **eliminar cuenta** y **cambiar contraseña**.
- **Base local cifrada** con SQLCipher.
- **Política de privacidad** y consentimiento en el registro (Ley 1581).
- **Despliegue de la API en Vercel.** La app apunta a `numis-drab.vercel.app`.
- Correcciones de la prueba en el celular ([17-revision-prueba-celular](17-revision-prueba-celular.md)).

### Fase 7 · Web (17 dic)
- **(D)** Landing, login y panel animado.
- **(L)** Sesión web con cookies seguras y panel con **datos reales**. Desde la web también se registran movimientos y se sincronizan con el celular.

### Fase 8 · Voz (17–18 dic)
- **Parser de voz** con expresiones colombianas ("20 lucas", "un palo", "media luca") que funciona sin internet.
- **Registro por voz sin abrir la app:** botón 🎤 en el widget, acción rápida "Registrar por voz" y enlace para atajos de Siri.
- **Mejoras del 18 dic:**
  - reconoce categorías renombradas ("Alimentación" → almuerzo);
  - "Completar a mano" llega con el monto que ya escuchó;
  - el botón largo del widget ahora es el micrófono.
- Se probó un **servidor MCP** (para consultar las finanzas desde Claude), pero **se decidió no incluirlo** y se quitó del proyecto.

### Fase 9 · Mejoras de la presentación (18 dic)
Después de presentar el proyecto pidieron dos mejoras, y se sumó el asistente:
- **Pregúntale a Numis sin IA:** responde preguntas como "¿cuánto gasté en comida este mes?" con reglas, gratis y sin internet.
- **Avisos por correo:** además de las notificaciones del celular, el servidor envía un correo cuando entra un ingreso, cuando se cobra o paga un recurrente y el día antes de un recurrente.
- **Conexión simulada de banco:** al crear un bolsillo de banco, un formulario (sin clave del banco) y un código de 6 dígitos al correo para confirmar.

### Fase 10 · Entrar con QR y revisión final (18–19 dic)
- **Entrar a la web con el QR, como WhatsApp Web:** el celular escanea el QR de la web (o escribe su código), muestra qué navegador lo pide y, al confirmar, la web entra sola al panel.
- **QR de descarga:** lleva a `/app`, que redirige a la APK vigente.
- **Revisión:** el teclado ya no tapa los campos del asistente, del banco, de Cuenta ni de la voz escrita; el QR de la web se arregló (fallaba con textos largos).

---

## 7. Cómo funciona cada funcionalidad

| Funcionalidad | Cómo funciona por dentro | Dónde está |
|---|---|---|
| **Registrar un gasto** | Teclado numérico, categoría y bolsillo, luego `saveQuickAdd` → repositorio → SQLite (pendiente) → sync. El dinero es un **entero en pesos** y el signo lo da el tipo. | `features/transactions`, `repos/` |
| **Saldos** | `pocketBalances()`: saldo inicial + ingresos − gastos ± traslados y metas. Se calculan cada vez. | `shared/calc/balances.ts` |
| **Reportes** | `buildReport()` y `comparePeriods()` sobre los movimientos de SQLite. Funcionan sin internet. | `shared/calc/reports.ts` |
| **Metas** | Lo ahorrado sale de los aportes; `savingsPlan()` calcula cuánto ahorrar por día, semana o mes. | `shared/calc/goals.ts` |
| **Presupuestos, recurrentes, hormiga, redondeo, disponible hoy** | Funciones puras con pruebas. Las ocurrencias de recurrentes usan un ID determinista (`uuidv5`) para no duplicarse entre celulares. | `shared/calc/smart.ts`, `recurring.ts` |
| **Bloqueo** | Huella o PIN del sistema; al volver de segundo plano se pide otra vez. | `features/lock` |
| **Modo bolsillo** | Ruta aislada `bolsillo/registro`, fuera de las pestañas: deja escribir pero no muestra saldos ni historial. | `app/bolsillo`, `features/pocketMode` |
| **Widget** | Se dibuja con JS (`react-native-android-widget`). Arriba Gasto, Ingreso y el primer favorito; abajo "🎤 Registrar por voz". Cada botón abre un enlace `numis://…`. Nunca muestra montos. | `src/widget`, `features/shortcuts` |
| **Voz** | `expo-speech-recognition` convierte la voz en texto (es-CO). `parseSpokenMovement()` saca el monto, el tipo, la categoría y la nota. Si entendió el monto y la categoría, guarda y ofrece **Deshacer**; si no, pide lo que falta. | `lib/speech.ts`, `features/voice`, `shared/voice` |
| **Sincronización** | Push y pull con cursor; gana la edición más reciente; borrado lógico. | `src/sync`, `api/v1/sync`, funciones SQL |
| **Notificaciones** | Locales (`expo-notifications`): recordatorio diario, metas por vencer o cumplidas, presupuestos. | `features/notifications` |
| **Foto de perfil** | Se sube a Storage (bucket privado `avatars`) por la API y se baja con un enlace firmado. | `features/profile`, `api/v1/me/avatar` |
| **CSV** | `movementsToCsv()` arma el archivo (en el celular o en el navegador, con la hora local). | `shared/calc/csv.ts` |
| **Web** | Login → cookies `httpOnly` → `/web/data` (lectura) y `/web/changes` (escritura) con las mismas reglas que el celular. | `apps/server/src/features/web` |
| **Pregúntale a Numis** | `parseQuestion()` clasifica la pregunta con reglas (palabras clave, periodo, categoría); `answerQuestion()` responde con los mismos cálculos de reportes, metas y presupuestos, leyendo SQLite. Sin IA, sin internet, $ 0. | `shared/assistant`, `features/assistant`, `app/(app)/asistente.tsx` |
| **Avisos por correo** | Al recibir un push (o un cambio de la web), el servidor ve los ingresos y recurrentes nuevos y, después de responder, envía el correo por SMTP. `email_events` evita repetirlos. Un cron diario de Vercel avisa los recurrentes de mañana. | `apps/server/src/features/notify`, `lib/mailer.ts`, `api/v1/cron` |
| **Conectar banco (simulado)** | Formulario → la app sincroniza → `POST /bank-links` crea un código de 6 dígitos (se guarda solo su HMAC) y lo envía al correo → `POST /bank-links/verify` lo comprueba (10 min, 5 intentos) y marca el bolsillo "Conectado · Banco •••• 1234", que vuelve al celular por el pull. | `features/bank`, `api/v1/bank-links`, `app/(app)/ajustes/conectar-banco.tsx` |
| **Entrar con QR** | La web pide un QR (`POST /web/qr`) y guarda un secreto en una cookie; el celular lo lee (`expo-camera`) y lo ata a su cuenta (`/qr-links/claim`), muestra el navegador y confirma (`/qr-links/decide`); la web, que pregunta cada 2 s, recibe la sesión una vez. | `shared/schemas/qr.ts`, `features/qr`, `features/linkDevice`, `app/(app)/ajustes/vincular.tsx`, `components/web/useQrLogin.ts` |

---

## 8. Seguridad, en corto

- **Tokens:** en el celular solo en SecureStore; en la web en cookies `httpOnly`.
- **Clave secreta de Supabase:** solo en el servidor (variables de Vercel y `.env.local`), nunca en el repo ni en la app.
- **Usuario:** la API usa el del token y **RLS** lo vuelve a comprobar en Postgres.
- **Datos en el celular:** base local cifrada (SQLCipher), bloqueo con huella y ocultar montos en segundo plano.
- **Intentos de login:** límite por IP.
- **Banco simulado:** nunca se pide la clave del banco, solo se guardan los últimos 4 dígitos y el código del correo se guarda cifrado (HMAC), vence en 10 minutos y admite 5 intentos.
- **Entrar con QR:** sesión solo para el navegador que pidió el QR, una vez, después de confirmar en el celular; se guardan solo hashes y vence en 3 minutos.
- **Correo:** la contraseña de aplicación de Gmail vive solo en las variables del servidor.

Detalle: [08-seguridad](08-seguridad.md).

---

## 9. Pruebas y calidad

- **≈445 pruebas automáticas** con Vitest:
  - cálculos (`shared`);
  - repositorios y servicios del celular, con SQLite real en Node;
  - rutas de la API;
  - migraciones SQL, con PGlite.
- `pnpm check` corre lint + tipos + pruebas en todo el monorepo. El **CI** lo repite en cada PR.
- Antes de cerrar una pantalla se prueba con datos extremos (nombres larguísimos, montos enormes, listas vacías).

Detalle: [14-pruebas](14-pruebas.md).

---

## 10. Cómo correrlo

```bash
pnpm install                 # desde la raíz, con Node 26 y pnpm 9.15.9
pnpm check                   # todo debe salir en verde
pnpm dev:server              # API y web en http://localhost:3000
pnpm --filter @numis/mobile start:dev-client   # Metro para la APK de desarrollo
```

- **Android:** instalar la APK de desarrollo (EAS) y escanear el QR de Metro, en la misma red Wi-Fi.
- **iPhone:** Expo Go (sin voz nativa ni widget).
- **La APK normal** (sin Metro) se compila al final del proyecto.

---

## 11. Lanzamiento de la v1.0 (21 dic)

Todo el trabajo de L y D está fusionado (hasta #60). Como el plan gratis de Supabase no permitía otro proyecto, **`numis-dev` pasó a ser producción**:

1. **Base limpia.** En una sola transacción se borraron todas las tablas, funciones, la secuencia y las cuentas, y se corrieron de nuevo las migraciones en orden. Queda igual a un proyecto nuevo: 11 tablas con RLS, 0 cuentas, 0 filas.
2. **Permisos mínimos.** La revisión encontró que Supabase deja `TRUNCATE`, `TRIGGER` y `REFERENCES` a `anon` y `authenticated`. `TRUNCATE` no respeta RLS. La migración `20261221100000_permisos_minimos.sql` los quita: `anon` sin acceso y `authenticated` solo `select`/`insert`/`update`.
3. **Vercel** no cambió: ya apuntaba a este proyecto. La API responde `version: "1.0.0"`.
4. **Variables de EAS** (`production` y `preview`): `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Son públicas (van dentro de la app). Sin ellas la APK normal se cierra al abrir, porque `.env.local` no se sube a EAS.
5. **APK normal:** `eas build -p android --profile production`. EAS la firma con la llave que guarda y sube solo el número de versión.
6. **Descarga:** el QR "Descargar app" de la web abre `/app`, que redirige a `APP_DOWNLOAD_URL` (variable de Vercel, tipo Config).
   - Apunta a `https://github.com/jmorenoyepes-ai/Numis/releases/latest/download/Numis.apk`: la APK del último GitHub Release publicado (hoy `v1.0.0`). El repositorio es público, así que baja sin iniciar sesión.
   - En las versiones siguientes basta publicar el Release nuevo con el archivo llamado `Numis.apk`; la variable no cambia.
   - Para editar la variable, Vercel pide un código al correo de la cuenta (se puede borrar y volver a crear sin código).
   - Un cambio de variable solo aplica con un despliegue nuevo. El "Redeploy" manual de Vercel pide un código al correo de la cuenta; también sirve fusionar cualquier PR a `main`.

**Para las próximas versiones:** subir `version` en `apps/mobile/app.json`, compilar con el mismo perfil, crear el Release `vX.Y.Z` con el archivo `Numis.apk` (el enlace de descarga no cambia). Las migraciones nuevas se corren en este mismo proyecto. Es producción: nada de datos de prueba. Para probar, crear una cuenta y borrarla desde la app.

Opcional, después de la v1.0: pruebas E2E con Maestro y de componentes con RNTL (docs/14), y presupuestos y recurrentes en `GET /web/data` para que el chat de la web responda igual que el del celular.
