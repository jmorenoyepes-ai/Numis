# Numis 🪙

**Pagas, abres, anotas. Listo.**
Gestor de finanzas personales y gastos rápidos, **offline-first**. Registra ingresos y gastos en segundos, con o sin internet, y se sincroniza cuando vuelve la conexión.

> *Numis* viene del latín *nummus*, "moneda".

## Estado
📐 **Fase de especificación.** Aún no hay código; el primer paso es el Sprint 0 de [docs/11-roadmap.md](docs/11-roadmap.md).

## Stack
Expo (React Native) + Expo Router · SQLite + Drizzle · Next.js (TypeScript) · Supabase (Postgres + Auth) · monorepo pnpm + Turborepo.

## Documentación (SDD)
| # | Documento | Contenido |
|---|---|---|
| 01 | [Visión y alcance](docs/01-vision-y-alcance.md) | Problema, principios, usuarios, qué entra y qué no |
| 02 | [Requisitos (SRS)](docs/02-srs-requisitos.md) | Requisitos funcionales y no funcionales con ID, prioridad y fase |
| 03 | [Historias de usuario](docs/03-historias-de-usuario.md) | Épicas, historias y criterios de aceptación |
| 04 | [Arquitectura](docs/04-arquitectura.md) | Stack, estructura del monorepo, capas, decisiones (ADR) |
| 05 | [Modelo de datos](docs/05-modelo-de-datos.md) | Tablas, RLS y fórmulas (saldos, metas, disponible hoy…) |
| 06 | [Sincronización](docs/06-sincronizacion.md) | Push/pull, conflictos, reintentos, casos de prueba |
| 07 | [API](docs/07-api.md) | Endpoints y formatos |
| 08 | [Seguridad](docs/08-seguridad.md) | Sesión, bloqueo, modo bolsillo, privacidad |
| 09 | [Pantallas y flujos](docs/09-pantallas-y-flujos.md) | Navegación y wireframes |
| 10 | [Sistema de diseño](docs/10-sistema-de-diseno.md) | Paleta Terracota, tipografía, movimiento, voz y tono |
| 11 | [Roadmap](docs/11-roadmap.md) | Fases y sprints |
| 12 | [Reparto de trabajo](docs/12-reparto-de-trabajo.md) | Roles y forma de trabajar en paralelo |
| 13 | [Convenciones](docs/13-convenciones.md) | Ramas, commits, PRs, definición de hecho |
| 14 | [Pruebas](docs/14-pruebas.md) | Estrategia por nivel |
| 15 | [IA y aprendizaje](docs/15-ia-y-aprendizaje.md) | SDD con Claude Code, skills, RAG |
| 16 | [Sprint 0](docs/16-sprint-0.md) | Quién hace qué en el Sprint 0 e instrucciones para el agente de D |
| 17 | [Revisión en el celular](docs/17-revision-prueba-celular.md) | Ajustes de la prueba de diciembre 2026, por fase y rol, con instrucciones para D |
| 18 | [Guía del proyecto](docs/18-guia-del-proyecto.md) | Qué es, cómo se hizo paso a paso, tecnologías y cómo funciona cada parte |

## Estructura prevista
```
apps/mobile     Expo (lo principal)
apps/server     Next.js: API /api/v1 y, al final, la web
packages/shared Tipos, esquemas Zod y cálculos compartidos
docs/           Esta especificación
```

## Equipo
- **jmorenoyepes-ai · Lógica (L):** datos, API, sincronización (Android, PC Windows).
- **marlon777-design · Diseño (D):** interfaz, sistema de diseño, animaciones (iPhone, PC Windows).
