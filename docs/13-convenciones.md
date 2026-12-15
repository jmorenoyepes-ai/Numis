# 13 · Convenciones

## Ramas (GitHub Flow)
- `main`: siempre estable y desplegable. **Protegida**: solo entra por PR con 1 aprobación y CI verde.
- Ramas cortas: `tipo/ID-descripcion`, por ejemplo `feat/HU-10-registro-rapido`, `fix/sync-duplicados`, `docs/modelo-metas`.
- Integrar seguido (máx. 2–3 días por rama). Se actualizan con `git rebase main`.

## Commits (Conventional Commits, en español)
```
feat(mobile): teclado numérico del registro rápido (HU-10)
fix(sync): no marcar synced si local_version cambió
docs(srs): agregar RF-SMART-06
test(shared): casos del plan de ahorro
chore(ci): caché de pnpm
```
Ámbitos: `mobile`, `server`, `shared`, `sync`, `db`, `ui`, `docs`, `ci`.

## Pull requests
Plantilla (`.github/pull_request_template.md`):
```
## Qué cambia
## Historia / requisitos
HU-xx · RF-xx-xx
## Cómo probarlo
## Capturas (si hay interfaz) — claro y oscuro
## Checklist
- [ ] Docs actualizadas si cambió el comportamiento
- [ ] Pruebas agregadas o actualizadas
- [ ] Probado sin internet (si toca datos)
- [ ] Probado en Expo Go (iPhone) y Android
```

## Definición de "Hecho"
Una historia está hecha cuando:
1. Cumple **todos** sus criterios de aceptación.
2. Tiene pruebas (ver [14-pruebas](14-pruebas.md)).
3. Funciona **sin internet** (si aplica).
4. Se ve bien en claro y oscuro, y con letra grande.
5. CI en verde, PR aprobado y fusionado.
6. `docs/` refleja lo que se construyó.

## Código
- TypeScript `strict`. Prohibido `any` (usar `unknown` y validar con Zod).
- ESLint + Prettier con la configuración compartida del monorepo.
- **Nombres:** código en **inglés** (`useQuickAdd`, `transactions`); textos de la interfaz y documentación en **español**.
- Los textos de la interfaz se centralizan en `src/i18n/es.ts` (aunque solo haya un idioma), para cuidar el tono en un solo lugar.
- Dinero: siempre `number` entero en pesos. Para mostrarlo, `formatCOP()` de `shared`. Nunca usar `toFixed`.
- Fechas: guardar en UTC ISO; mostrar con la zona del dispositivo; periodos con las funciones de `shared/dates`.
- Las pantallas no importan Drizzle: usan hooks de `features/` → `repos/`.
- Componentes: un archivo por componente, `PascalCase.tsx`; hooks `useAlgo.ts`.

## Versionado
SemVer en la app (`1.0.0`). Cada APK publicada lleva un *tag* `v1.0.0` y un *Release* en GitHub con notas.

## Secretos
- Nunca en el repo. Plantillas `.env.example` con las claves vacías.
- La app solo puede tener la `anon key` de Supabase y la URL de la API (variables `EXPO_PUBLIC_*`).
