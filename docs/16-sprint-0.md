# 16 · Sprint 0 · quién hace qué

Repositorio: https://github.com/jmorenoyepes-ai/Numis

El Sprint 0 deja los **cimientos** listos para que los dos programen en paralelo sin pisarse (ver el reparto general en [12-reparto-de-trabajo](12-reparto-de-trabajo.md)).

| Persona | Rol | Celular | Carpetas que le pertenecen |
|---|---|---|---|
| **L** · jmorenoyepes-ai | Lógica | Android | `packages/shared`, `apps/server`, `.github/`, Supabase, y más adelante `apps/mobile/src/{db,repos,sync,lib}` |
| **D** · compañero | Diseño | iPhone | `apps/mobile` (pantallas, `src/ui`, `src/theme`, `app.json`, assets) |

## Lo que ya está en `main` (primer commit)
- La especificación completa en `docs/`, `README.md` y `CLAUDE.md`.
- La raíz del monorepo: `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `tsconfig.base.json`, Prettier, `.editorconfig` y `.gitignore`.
- **Todavía no hay apps.** `apps/mobile` la crea D; `apps/server` y `packages/shared` los crea L.

---

## Parte L · lógica (jmorenoyepes-ai + Claude)
Cada punto va en su propia rama con PR, y D lo revisa.

| # | Tarea | Rama | Quién |
|---|---|---|---|
| L1 | `packages/shared`: dinero (`formatCOP`), fechas y periodos, IDs (UUID v7/v5), esquemas Zod de entidades, auth y sync, cálculo del plan de metas; pruebas Vitest con ≥ 90 % de cobertura | `feat/sprint0-shared` | Claude |
| L2 | `apps/server` (Next.js): `GET /api/v1/health`, formato de errores, lectura del token | `feat/sprint0-server` | Claude |
| L3 | Primera migración SQL: tablas, RLS, secuencia y trigger de `server_version` | `feat/sprint0-db` | Claude |
| L4 | CI en GitHub Actions (lint, typecheck, test) + plantilla de PR | `chore/sprint0-ci` | Claude |
| L5 | Crear los proyectos **Supabase** `numis-dev` y `numis-prod` (plan gratis) y pasar las claves por un canal privado, **nunca** en el repo | — | **Tú** (necesita tu cuenta) |
| L6 | Conectar el repo a **Vercel** para desplegar `apps/server` | — | **Tú** |
| L7 | En GitHub: invitar a D como colaborador (Settings › Collaborators) y proteger `main` (PR obligatorio, 1 aprobación, CI verde) | — | **Tú** |
| L8 | Revisar el PR de D (`feat/sprint0-mobile-base`) | — | Tú + Claude |

---

## Parte D · diseño (compañero)

### Antes de empezar
1. Aceptar la invitación de colaborador en GitHub.
2. Instalar **Node 22 o superior** y **pnpm 9** (`corepack enable` y luego `corepack prepare pnpm@9.15.9 --activate`).
3. Instalar **Expo Go** en el iPhone (debe ser compatible con el **SDK 58**).
4. Clonar: `git clone https://github.com/jmorenoyepes-ai/Numis.git` y abrir la carpeta con su agente de IA.
5. Leer: `CLAUDE.md`, `docs/09-pantallas-y-flujos.md`, `docs/10-sistema-de-diseno.md` y este documento.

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
Trabajo en el monorepo Numis (pnpm + Turborepo). Soy la persona D (diseño) y uso iPhone con Expo Go.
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
- [ ] D muestra el Catálogo en el iPhone (claro y oscuro).
- [ ] L muestra `/api/v1/health` respondiendo desde Vercel y las pruebas de `shared` en verde en CI.
- [ ] Los dos revisan juntos `docs/05` y `docs/06` antes de empezar la Fase 1.
