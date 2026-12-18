# 12 · Reparto de trabajo

## Roles
| | **L · Lógica · jmorenoyepes-ai** | **D · Diseño · marlon777-design** |
|---|---|---|
| Fortaleza | Lógica, datos, backend | Diseño, interfaz |
| Celular | **Android**: prueba APK, widget, acciones rápidas, voz | **iPhone**: prueba en Expo Go la experiencia iOS |
| Dueño de | `apps/server`, `packages/shared`, `apps/mobile/src/{db,repos,sync,lib}`, CI, Supabase | `apps/mobile/src/app/` (pantallas), `src/ui`, `src/theme`, animaciones, textos, íconos, logo, wireframes |
| Revisa | Los PRs de D que toquen datos | Los PRs de L que toquen pantallas o textos |

> "Dueño" no quiere decir que el otro no pueda tocar esa parte. Quiere decir que esa persona revisa siempre los cambios en ella y decide en caso de duda.

## Cómo trabajar en paralelo sin pisarse
Cada historia se divide en tres partes que se conectan por un **contrato**:
1. **Contrato** (los dos, 15 min): el tipo o hook que la pantalla va a usar. Por ejemplo:
   ```ts
   // src/features/transactions/useQuickAdd.ts
   export function useQuickAdd(): {
     topCategories: Category[]; pockets: Pocket[]; last: { categoryId; pocketId };
     save(input: QuickAddInput): Promise<Transaction>; undo(id: string): Promise<void>;
   }
   ```
2. **L** implementa el hook de verdad (repositorio, SQLite, pruebas).
3. **D** construye la pantalla contra una **versión falsa** del hook (datos de ejemplo) y luego cambia a la real.

Así D no espera a que la base de datos esté lista y L no espera a que la pantalla exista.

## Reparto por fase
| Fase | L | D |
|---|---|---|
| 0 | Monorepo, Supabase, API, CI | Expo, tema, componentes base, wireframes |
| 1 | Esquema local, repos, auth API, sesión, bloqueo | Auth, onboarding, registro rápido, lista, Inicio, tema |
| 2 | Endpoints sync + motor de sync | Estados de sync, indicadores, primer pull, cerrar sesión |
| 3 | Cálculos de reportes y metas, notificaciones | Gráficas, pantallas de metas, celebración |
| 4 | Acciones rápidas, modo bolsillo (lógica), widget, recordatorios | Favoritos, modo bolsillo (interfaz), rachas, privacidad |
| 5 | Recurrentes, cálculos de presupuestos/hormiga/disponible | Pantallas y tarjetas de Inicio de cada función |
| 6 | SQLCipher, exportar, eliminar cuenta, Maestro | Pulido, `break-ui`, accesibilidad, ícono y pantalla de inicio |
| 7 | Endpoints web, auth web | Diseño e implementación de la web |
| 8 | Parser de voz y registro por voz | Interfaz del asistente y de la voz |

## Rotación para aprender
Cada **3 sprints**, cada uno toma **una** historia del área del otro (con el otro como revisor). Así los dos entienden toda la app, y nadie queda como el único que sabe cómo funciona el sync.

## Acuerdos
- Nadie hace *merge* de su propio PR sin la aprobación del otro (salvo cambios de solo documentación).
- Un PR = una historia o tarea, idealmente < 400 líneas.
- Si algo bloquea más de 2 horas → avisar por el chat.
