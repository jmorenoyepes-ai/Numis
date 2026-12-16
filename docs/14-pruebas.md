# 14 · Estrategia de pruebas

Se prueba más donde un error cuesta más: **el dinero y la sincronización**. Las pantallas se prueban menos y se revisan más a ojo.

| Nivel | Herramienta | Qué se prueba | Exigencia |
|---|---|---|---|
| Unitarias | **Vitest** | `packages/shared`: dinero, fechas y periodos, metas, reportes, disponible hoy, hormiga, redondeo, recurrentes, esquemas Zod | **≥ 90 % de cobertura**, bloquea el PR |
| Repositorios y motor de sync | **Vitest + `node:sqlite`** (Node 26 lo trae; ver `apps/mobile/src/db/testing`) | El mismo esquema Drizzle corre en Node: repos marcan `pending`, el motor aplica pull/push y resuelve conflictos | Los 8 casos de [06-sincronizacion](06-sincronizacion.md) obligatorios |
| API | **Vitest** contra el proyecto Supabase `dev` (o Supabase local con Docker si el equipo lo tiene) | Auth, push/pull, RLS: un usuario **no** puede leer ni escribir datos de otro | Todo endpoint con al menos el caso feliz, uno inválido y uno sin autorización |
| Componentes | **Jest + React Native Testing Library** | Registro rápido (teclado, guardar, deshacer), `AmountText`, formularios | Componentes críticos |
| De punta a punta | **Maestro** (YAML, gratis) en Android | 1) Registro → onboarding → primer gasto. 2) Gasto en modo avión → saldo actualizado. 3) Crear meta y aportar | Desde la Fase 6, antes de cada release |
| Manual | Los dos celulares | Demo del viernes, modo avión, letra grande, modo oscuro, `break-ui` | Cada sprint |

## Ejemplos de casos unitarios obligatorios
- `formatCOP(1284500)` → `"$ 1.284.500"`; `parseCOP("12.500")` → `12500`.
- Semana del jueves 17-dic-2026 → lunes 14 a domingo 20.
- Plan de meta $ 600.000 en 60 días → 10.000 / 70.000 / 300.000.
- Meta con faltante 0 → plan en 0 y estado cumplida.
- Disponible hoy negativo → mensaje de "ya te pasaste".
- Ocurrencias de recurrente mensual el día 31 en febrero → último día del mes.
- `uuidv5` de recurrente: mismo id en dos ejecuciones.

## CI (GitHub Actions)
En cada PR: `pnpm install` → `turbo lint typecheck test`. Las pruebas de API contra Supabase corren solo en `main` (para no gastar el plan gratuito en cada PR) o manualmente.
