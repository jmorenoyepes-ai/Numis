# 01 · Visión y alcance

## El problema
La gente gasta plata todo el día en cosas pequeñas: el pasaje, un tinto, un chicle, una empanada. Casi nadie las anota porque **anotar es más lento que pagar**. Las apps de finanzas cargan, piden internet o tienen formularios largos, y a fin de mes nadie sabe a dónde se fue la plata.

## La propuesta
**Numis** es un gestor de finanzas personales para registrar ingresos y gastos **en menos de 3 segundos, con o sin internet**. Lleva el saldo de cada bolsillo, muestra reportes claros, ayuda a cumplir metas de ahorro y avisa a tiempo, en un tono cercano y colombiano.

> **Promesa:** "Pagas, abres, anotas. Listo."

## Principios del producto
1. **Primero lo local (offline-first).** Todo se guarda en el celular al instante. El servidor es un respaldo que se sincroniza cuando hay internet; la app nunca espera una API para funcionar.
2. **Rápido por encima de completo.** Lo único obligatorio para registrar un movimiento es el **monto**. La categoría y el bolsillo se precargan; la descripción es opcional.
3. **Privado por defecto.** Se entra con huella o PIN del sistema, y en el selector de apps no se ven los saldos.
4. **Sin regaños.** La app acompaña y no juzga ("Pilas, ya vas en el 80 % del presupuesto de comida").
5. **Todo cuadra.** Los saldos y el progreso de las metas se **calculan** a partir de los movimientos, nunca se guardan "a mano". Por eso no se descuadran.

## Usuarios
| Persona | Necesidad principal |
|---|---|
| **Estudiante** que usa transporte público | Anotar pasajes y antojos rápido; saber cuánto le queda en la semana. |
| **Trabajador** con salario mensual | Ver a dónde se va el sueldo, ahorrar para algo concreto. |
| **Independiente** con ingresos variables | Registrar ingresos irregulares y promediar cuánto le entra. |

Cualquier persona puede usarla. El idioma es español (Colombia) y la moneda pesos colombianos (COP).

## Alcance

### Entra (por fases; ver [11-roadmap](11-roadmap.md))
- Registro, inicio de sesión (correo o usuario), recuperación de contraseña, cuenta usable en **varios dispositivos**.
- Desbloqueo con huella o PIN del sistema, con bloqueo configurable.
- **Bolsillos** (efectivo, Nequi, banco…) con transferencias entre ellos.
- Categorías propias de ingreso y de gasto, con ícono y color.
- Movimientos: crear, editar, borrar (con deshacer).
- Reportes diarios, semanales y mensuales con promedios y comparación con el periodo anterior.
- **Metas de ahorro** que descuentan del saldo, con plan diario/semanal/mensual.
- Sincronización automática.
- Las 11 ideas diferenciadoras: modo bolsillo, accesos directos y widget, atajos favoritos, detector de gastos hormiga, "disponible hoy", redondeo a la meta, movimientos recurrentes, presupuestos por categoría, recordatorios y rachas, registro por voz.
- Exportar datos (CSV) y eliminar la cuenta.
- **Web** (al final): panel de reportes, gestión de categorías, metas y exportación. Sin modo offline.

### No entra
- Conexión con bancos o Nequi (lectura automática de movimientos).
- Varias monedas.
- Cuentas compartidas entre personas (gastos en pareja, "vaca").
- Inversiones, créditos, impuestos.
- Publicación en tiendas (se entrega **APK**; iOS se prueba en Expo Go).

## Objetivo de aprendizaje
El proyecto es propio y para aprender. Además del producto, el equipo quiere dominar: **SDD** (desarrollo guiado por especificaciones), React Native con Expo, offline-first y sincronización, Next.js con TypeScript, Supabase, y el uso de **Claude Code con skills, MCP y RAG** (ver [15-ia-y-aprendizaje](15-ia-y-aprendizaje.md)).

## Métricas de éxito
| Métrica | Meta |
|---|---|
| Tiempo desde tocar el ícono hasta guardar un gasto (arranque en frío, sin internet) | ≤ 3 s en un Android de gama media |
| Movimientos perdidos en la sincronización | 0 |
| Toques para registrar un gasto con atajo favorito | 1 (desde acceso directo) |
| Fallos (crashes) | 0 en el flujo de registro rápido |
