# 16 · Sprint 0 · quién hace qué

Repositorio: https://github.com/jmorenoyepes-ai/Numis

El Sprint 0 deja los **cimientos** listos para que los dos programen en paralelo sin pisarse (ver el reparto general en [12-reparto-de-trabajo](12-reparto-de-trabajo.md)).

| Persona | Rol | Celular | Carpetas que le pertenecen |
|---|---|---|---|
| **L** · jmorenoyepes-ai | Lógica | Android | `packages/shared`, `apps/server`, `.github/`, Supabase, y más adelante `apps/mobile/src/{db,repos,sync,lib}` |
| **D** · marlon777-design | Diseño | iPhone | `apps/mobile` (pantallas, `src/ui`, `src/theme`, `app.json`, assets) |

## Lo que ya está en `main` (primer commit)
- La especificación completa en `docs/`, `README.md` y `CLAUDE.md`.
- La raíz del monorepo: `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, Prettier, `.editorconfig` y `.gitignore`.
- **Todavía no hay apps.** `apps/mobile` la crea D; `apps/server` y `packages/shared` los crea L.

---

## Parte L · lógica (jmorenoyepes-ai + Claude)
Cada punto va en su propia rama con PR, y marlon777-design lo revisa.

| # | Tarea | Rama | Quién |
|---|---|---|---|
| L1 | `packages/shared`: dinero (`formatCOP`), fechas y periodos, IDs (UUID v7/v5), esquemas Zod de entidades, auth y sync, cálculo del plan de metas; pruebas Vitest con ≥ 90 % de cobertura | `feat/sprint0-shared` | Claude |
| L2 | `apps/server` (Next.js): `GET /api/v1/health`, formato de errores, lectura del token | `feat/sprint0-server` | Claude |
| L3 | Primera migración SQL: tablas, RLS, secuencia y trigger de `server_version` | `feat/sprint0-db` | Claude |
| L4 | CI en GitHub Actions (lint, typecheck, test) + plantilla de PR | `chore/sprint0-ci` | Claude |
| L5 | Crear los proyectos **Supabase** `numis-dev` y `numis-prod` (plan gratis). Las claves **nunca** van al repo ni al chat | — | **jmorenoyepes-ai** (su cuenta) |
| L6 | Conectar el repo a **Vercel** para desplegar `apps/server` (cuando L2 esté en `main`) | — | **jmorenoyepes-ai** · hecho en la Fase 6 (ver 04 › Despliegue de la API en Vercel) |
| L7 | En GitHub: invitar a marlon777-design como colaborador y proteger `main` | — | **jmorenoyepes-ai** |
| L8 | Revisar el PR de marlon777-design (`feat/sprint0-mobile-base`) | — | jmorenoyepes-ai + Claude |

---

## ¿Y Docker?
**No se usa Docker para desarrollar** (ver ADR-10 en [04-arquitectura](04-arquitectura.md)). La app se prueba con Expo Go, y el iPhone tiene que conectarse por Wi-Fi al servidor Metro del computador; dentro de Docker en Windows eso se vuelve lento y frágil. El servidor se despliega en Vercel y la base de datos vive en Supabase, así que tampoco hay nada que "contenerizar".

Las versiones se igualan en los dos computadores así:

| Qué | Dónde | Efecto |
|---|---|---|
| Node **26** (LTS) | `.nvmrc` + `engines.node` en `package.json` | Con otra versión, `pnpm install` falla con un mensaje claro (`engine-strict=true` en `.npmrc`) |
| pnpm **9.15.9** | `packageManager` + `engines.pnpm` | Los dos usan el mismo gestor |
| Todas las librerías | `pnpm-lock.yaml` (se sube al repo) | Versiones exactas idénticas |
| Expo SDK 58 | `apps/mobile/package.json` | Se instalan librerías solo con `npx expo install` |
| Saltos de línea | `.gitattributes` | Sin conflictos falsos entre computadores |

Docker solo aparecerá más adelante si deciden correr **Supabase en local** (su CLI lo necesita). Es opcional.

## Preparar el computador (los dos, Windows)
1. **Git:** instalar desde https://git-scm.com/download/win (opciones por defecto). Configurar la identidad:
   ```powershell
   git config --global user.name "TU_USUARIO_DE_GITHUB"
   git config --global user.email "EL_CORREO_DE_TU_CUENTA_DE_GITHUB"
   ```
2. **Node 26 LTS:** instalar el `.msi` desde https://nodejs.org (versión 26). Cerrar y volver a abrir la terminal y comprobar:
   ```powershell
   node -v
   where.exe node
   ```
   `node -v` debe mostrar `v26…`, y la **primera** ruta de `where.exe` debe ser `C:\Program Files\nodejs\node.exe`. Si aparece otra carpeta de Node antes, hay que quitarla del PATH (ver el paso 1 de jmorenoyepes-ai).
3. **pnpm 9.15.9:**
   ```powershell
   npm install -g pnpm@9.15.9
   ```
   Comprobar que `pnpm -v` muestra `9.15.9` y que `pnpm exec node -v` muestra `v26…`.
4. **VS Code** con Claude Code (o el agente de IA que use cada uno).
5. **Clonar e instalar:**
   ```powershell
   git clone https://github.com/jmorenoyepes-ai/Numis.git
   cd Numis
   pnpm install
   ```
6. **Firewall de Windows:** la primera vez que se corra `pnpm dev:mobile`, Windows pregunta si Node puede usar la red. Hay que permitirlo en **redes privadas**; si no, el celular no encuentra Metro.
7. **Celular:** instalar **Expo Go** (App Store o Play Store). El celular y el PC deben estar en la **misma red Wi-Fi**. Si la red de la universidad o del trabajo bloquea la conexión, usar `npx expo start --tunnel` dentro de `apps/mobile`.

## Pasos manuales de jmorenoyepes-ai
Estos pasos necesitan la cuenta de jmorenoyepes-ai, así que ningún agente los puede hacer por él.

**1. Arreglar el Node viejo de su PC.** `pnpm` está instalado dentro de `C:\Users\Alejo\node-v20.18.1-win-x64` y corre con Node 20.18, demasiado viejo.
1. Tecla Windows → escribir **"variables de entorno"** → abrir *Editar las variables de entorno de esta cuenta*.
2. En **Variables de usuario** › `Path` › *Editar*: seleccionar `C:\Users\Alejo\node-v20.18.1-win-x64` › *Eliminar* › *Aceptar*.
3. Revisar también **Variables del sistema** › `Path` por si aparece ahí.
4. Cerrar **todas** las terminales y VS Code, abrir una nueva y seguir los pasos 2 y 3 de *Preparar el computador*.
5. Cuando `pnpm exec node -v` muestre `v26…`, se puede borrar la carpeta `C:\Users\Alejo\node-v20.18.1-win-x64`.

**2. Invitar a marlon777-design.** En GitHub: repo **Numis** › *Settings* › *Collaborators* › *Add people* › escribir `marlon777-design` › *Add*. Él recibe un correo y debe aceptar.

**3. Proteger `main`.** *Settings* › *Rules* › *Rulesets* › *New ruleset* › *New branch ruleset*:
- Nombre: `main protegida` · *Enforcement status*: **Active**.
- *Target branches* › *Add target* › *Include default branch*.
- Marcar **Restrict deletions**, **Block force pushes** y **Require a pull request before merging** con *Required approvals* = **1**.
- *Require status checks to pass* se activa **después**, cuando el CI (L4) ya haya corrido una vez.
- *Create*. Desde ese momento ni él ni marlon777-design pueden subir directo a `main`: todo entra por PR.

**4. Crear Supabase** (https://supabase.com › *Start your project* › entrar con GitHub):
1. *New project* › nombre `numis-dev` › región **South America (São Paulo)** (la más cercana a Colombia) › generar una contraseña de base de datos y guardarla en un gestor de contraseñas › plan **Free**.
2. Repetir con `numis-prod`.
3. En cada proyecto, *Project Settings* › *API Keys*: ahí están la **URL**, la clave **publishable/anon** y la clave **secret/service_role**. **No pegarlas en el chat ni en el repo.** Cuando exista `apps/server`, se copian a mano en `apps/server/.env.local` (que está en `.gitignore`) y, al conectar Vercel, en sus variables de entorno.
4. Recordar: Supabase gratis pausa los proyectos tras 7 días sin uso; se reactivan desde el panel.
5. En `numis-dev`: *Authentication* › *Sign In / Providers* › *Email*: dejarlo activo y **apagar "Confirm email"** (solo en dev, para que las pruebas no dependan del correo).
6. **Ejecutar la migración** (cuando L3 esté en `main`): *SQL Editor* › *New query* › pegar todo el contenido de `apps/server/supabase/migrations/20261215000000_esquema_inicial.sql` › *Run*. Debe decir *Success. No rows returned*. En *Table Editor* aparecen las 8 tablas con el candado de RLS activo. Cada migración nueva se ejecuta igual y **en orden**; nunca se edita una que ya se ejecutó.
7. **Conectar el servidor local** a `numis-dev`: copiar `apps/server/.env.example` a `apps/server/.env.local` y pegar ahí (no en el chat ni en el repo) los valores de *Project Settings* › *API Keys* y *Data API*: `SUPABASE_URL` (Project URL), `SUPABASE_PUBLISHABLE_KEY` (Publishable key) y `SUPABASE_SECRET_KEY` (Secret key). Luego `pnpm dev:server` y abrir `http://localhost:3000/api/v1/auth/username-available?u=prueba` → debe responder `{"available":true}`.

**5. Vercel** (después de que L2 esté en `main`): https://vercel.com › entrar con GitHub › *Add New* › *Project* › importar **Numis** › *Root Directory* = `apps/server` › agregar las variables de entorno de `numis-prod` › *Deploy*.

**6. Cuenta de Expo** (gratis, https://expo.dev/signup), necesaria más adelante para generar el APK con EAS.

---

## Parte D · diseño (marlon777-design)

### Antes de empezar
1. Aceptar la invitación de colaborador que llega al correo de su cuenta de GitHub.
2. Seguir **Preparar el computador** (arriba) completo.
3. Leer: `CLAUDE.md`, `docs/09-pantallas-y-flujos.md`, `docs/10-sistema-de-diseno.md` y este documento.

### Tareas
| # | Tarea | Hecho cuando… |
|---|---|---|
| D1 | Crear `apps/mobile` con la plantilla oficial de Expo (SDK 58) dentro del monorepo | `pnpm install` en la raíz funciona y la app abre en Expo Go |
| D2 | Limpiar la plantilla y configurar la marca: nombre **Numis**, `slug`/`scheme` `numis`, colores Terracota en el ícono adaptable y la pantalla de inicio | No queda nada de ejemplo de Expo |
| D3 | **Tokens de tema** en `src/theme/` (colores claro/oscuro, tipografía, espacios, radios, colores de categorías), exactamente como en `docs/10`, con un hook `useTheme()` que respete claro/oscuro/sistema | Cambiar el tema del iPhone cambia la app |
| D4 | Fuentes **Fraunces** y **Figtree** con `@expo-google-fonts`, cargadas antes de ocultar la pantalla de inicio | No hay parpadeo de fuente |
| D5 | Componentes base en `src/ui/`: `Text`, `Button`, `Card`, `Chip`, `AmountText`, `Sheet`, `Toast` (detalle abajo) | Todos usan solo tokens; ningún color escrito a mano |
| D6 | Pantalla **Catálogo** (temporal, en `src/app/index.tsx`) que muestre todos los componentes, con un interruptor claro/oscuro | Es la demo del viernes |
| D7 | Wireframes en Figma (gratis) de: registro rápido, Inicio, bloqueo y onboarding | Enlace en el PR |

### Detalle de los componentes (D5)
- **Text:** variantes `amountXl`, `title`, `heading`, `body`, `label`, `caption` (escala de `docs/10`), `maxFontSizeMultiplier={1.3}`.
- **Button:** variantes `primary` / `secondary` / `ghost`, estado deshabilitado, escala `0.97` al presionar (~120 ms, Reanimated, solo `transform`), alto mínimo 44, háptica opcional.
- **Card:** fondo `surface`, radio 20, sin sombras pesadas.
- **Chip:** seleccionado / no seleccionado, con ícono (Phosphor), radio completo.
- **AmountText:** recibe `amount` (entero en pesos) y `type` (`expense` | `income` | `neutral`). Gasto: color `ink` con "−"; ingreso: color `income` con "+". Siempre `fontVariant: ['tabular-nums']`. Para formatear usa `formatCOP` de `@numis/shared` cuando L1 esté en `main`; mientras tanto, una función temporal marcada con `// TODO(L1)`.
- **Sheet:** hoja desde abajo, se cierra arrastrando (también con un gesto rápido) y respeta el área segura.
- **Toast:** entra y sale por abajo, se descarta deslizando, con acción opcional ("Deshacer").
- Para todos: respetar movimiento reducido (`useReducedMotion`), `accessibilityRole` y `accessibilityLabel`. Nada aparece desde `scale(0)`.

### Lo que D **no** toca en este sprint
`packages/shared`, `apps/server`, `.github/` y cualquier cosa de base de datos o sincronización. Si necesita algo de ahí, lo pide en el chat o abre un issue.

### Reglas de colaboración
- Rama: `feat/sprint0-mobile-base`. Commits pequeños, en español, con Conventional Commits (`feat(ui): botón primario`). Ver `docs/13-convenciones.md`.
- El PR lleva capturas en claro y oscuro desde el iPhone.
- **Conflictos en `pnpm-lock.yaml`:** quien fusione de segundo hace `git rebase main`, ejecuta `pnpm install` y sube el lockfile regenerado. No se edita a mano.
- Al fusionarse L1, D agrega `"@numis/shared": "workspace:*"` a `apps/mobile/package.json` y reemplaza la función temporal de dinero.

### Instrucciones para pegarle a su agente de IA
```text
Trabajo en el monorepo Numis (pnpm + Turborepo). Soy marlon777-design, la persona D (diseño); uso un PC con Windows y un iPhone con Expo Go.
Antes de nada lee CLAUDE.md, docs/09-pantallas-y-flujos.md, docs/10-sistema-de-diseno.md y docs/16-sprint-0.md (sección "Parte D").
Responde en español.

Tarea: Sprint 0, tareas D1 a D6, en la rama feat/sprint0-mobile-base.
1. D1: dentro de apps/ ejecuta `npx create-expo-app@latest mobile --template default --no-install`.
   Borra la carpeta apps/mobile/.git que crea la plantilla (el repo ya existe en la raíz).
   En apps/mobile/package.json pon "name": "@numis/mobile" y agrega el script "typecheck": "tsc --noEmit".
   Instala desde la raíz con `pnpm install`. Para agregar librerías usa `npx expo install <paquete>` dentro de apps/mobile.
   Lee apps/mobile/AGENTS.md: Expo cambia en cada SDK, consulta la documentación de la versión 58 antes de usar una API.
2. D2: quita todo el ejemplo de la plantilla y configura app.json con la marca Numis (paleta Terracota de docs/10).
3. D3–D5: tokens en src/theme y componentes en src/ui según docs/10 y la lista de docs/16.
   Si están disponibles, usa las skills emil-design-eng, animate-expo y gestures.
   Solo colores de los tokens; montos con tabular-nums; gasto = ink con "−", ingreso = income con "+".
4. D6: pantalla Catálogo en src/app/index.tsx con todos los componentes y un interruptor claro/oscuro.
5. No toques packages/shared, apps/server ni .github.
Al terminar: `pnpm --filter @numis/mobile lint` y `pnpm --filter @numis/mobile typecheck` sin errores,
prueba en Expo Go y prepara el PR con capturas en claro y oscuro.
```

---

## Demo del viernes (fin del Sprint 0)
- [ ] marlon777-design muestra el Catálogo en el iPhone (claro y oscuro).
- [ ] L muestra `/api/v1/health` respondiendo desde Vercel y las pruebas de `shared` en verde en CI.
- [ ] Los dos revisan juntos `docs/05` y `docs/06` antes de empezar la Fase 1.
