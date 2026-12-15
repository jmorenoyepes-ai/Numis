# Numis · instrucciones para Claude Code

Responde siempre en **español**. Código en inglés; textos de la interfaz y documentación en español (Colombia, tuteo, tono cercano; ver `docs/10-sistema-de-diseno.md` › Voz y tono).

## Qué es
App móvil **offline-first** de finanzas personales (Expo) con API en Next.js y Supabase. Monorepo: `apps/mobile`, `apps/server`, `packages/shared`, `docs/`.

## Trabajamos con SDD
- La especificación en `docs/` es la fuente de verdad. **Antes de implementar una historia, lee** su entrada en `docs/03-historias-de-usuario.md` y los documentos que cite.
- Si lo que se pide contradice `docs/`, dilo y propone actualizar el documento **en el mismo cambio**; no implementes en silencio algo distinto.
- Cita los IDs (`HU-10`, `RF-TX-01`) en commits y PRs.

## Reglas que no se rompen
1. **La interfaz solo lee y escribe en SQLite.** Ninguna pantalla llama a la API para mostrar o guardar datos; solo el motor de `src/sync/` habla con el servidor.
2. **Toda escritura local pasa por `src/repos/`**, que pone `updated_at`, `sync_status='pending'` e incrementa `local_version`. Las pantallas no importan Drizzle.
3. **Nunca `DELETE`** en tablas sincronizables: borrado lógico con `deleted_at`.
4. **IDs UUID v7 generados en el cliente.** Ocurrencias de recurrentes: `uuidv5` determinista (ver `docs/05`).
5. **Dinero = entero en pesos**, positivo; el signo lo da `type`. Formatear con `formatCOP()` de `shared`. Nada de floats ni `toFixed`.
6. **Saldos y progreso de metas se calculan**, nunca se guardan.
7. Cálculos de negocio (metas, reportes, disponible hoy, hormiga, redondeo) viven en `packages/shared/src/calc/` como funciones puras con pruebas Vitest.
8. Esquemas Zod en `packages/shared`; la API valida toda entrada con ellos y usa el `user_id` del token, nunca uno del cuerpo.
9. Tokens solo en `expo-secure-store`. `SUPABASE_SERVICE_ROLE_KEY` solo en `apps/server`.
10. Las funciones núcleo deben funcionar en **Expo Go** (marlon777-design usa iPhone). Lo que requiere módulos nativos se protege con un chequeo y se oculta en Expo Go.
11. TypeScript estricto, sin `any`.

## Interfaz y diseño
- Usa los tokens de `src/theme` (paleta Terracota). Gastos en `ink` con "−", ingresos en `income` con "+"; nunca distinguir solo por color.
- Montos con `fontVariant: ['tabular-nums']`.
- Si están instaladas, usa estas skills: `emil-design-eng` (componentes), `animate-expo` (animaciones y háptica en Expo), `gestures` (hojas, deslizar), `break-ui` (datos extremos antes de cerrar una pantalla), `design-taste-frontend` (solo para la web de la Fase 7).
- El teclado numérico **no** se anima (se usa cientos de veces). Animaciones solo con `transform`/`opacity` en Reanimated; respetar movimiento reducido.

## Antes de dar algo por terminado
- Cumple los criterios de aceptación de la historia.
- Pruebas agregadas (ver `docs/14-pruebas.md`); `pnpm turbo lint typecheck test` en verde.
- Si toca datos: probado sin internet.
- `docs/` actualizado si cambió el comportamiento.

## Comandos
Requisitos: Node 26 (`.nvmrc`) y pnpm 9.15.9; con otras versiones `pnpm install` falla a propósito (`engine-strict`).
```bash
pnpm install                          # desde la raíz
pnpm check                            # lint + typecheck + test en todo el monorepo (lo mismo que el CI)
pnpm --filter @numis/shared test      # pruebas de un solo paquete
pnpm dev:server                       # API en http://localhost:3000/api/v1/health
pnpm dev:mobile                       # Expo (cuando exista apps/mobile)
```
- Migraciones SQL: `apps/server/supabase/migrations/` (nombre `AAAAMMDDHHMMSS_descripcion.sql`). Se prueban con PGlite en `supabase/migrations.test.ts` y se ejecutan en Supabase desde el SQL Editor, en orden. Nunca editar una migración ya ejecutada.
- Variables del servidor: copiar `apps/server/.env.example` a `.env.local`. Nunca subir claves.
- Base local del celular: el esquema está en `apps/mobile/src/db/schema.ts`. Si cambia, correr `pnpm --filter @numis/mobile db:generate` (crea la migración SQL y regenera `src/db/migrations/index.ts`) y subir ambos. Las pruebas de `src/repos` usan `node:sqlite` con el mismo driver de Drizzle que el celular.
