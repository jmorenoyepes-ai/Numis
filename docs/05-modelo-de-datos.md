# 05 · Modelo de datos

El mismo modelo existe en **Postgres (servidor)** y en **SQLite (celular)**, con pequeñas diferencias de tipos. El esquema de referencia es el de Drizzle en `apps/mobile/src/db/schema.ts` y las migraciones SQL en `apps/server/supabase/migrations/`.

## Reglas comunes a todas las tablas sincronizables

| Columna | Tipo (PG) | Tipo (SQLite) | Uso |
|---|---|---|---|
| `id` | `uuid` | `text` | **UUID v7 generado en el celular** |
| `user_id` | `uuid` → `auth.users` | `text` | Dueño |
| `created_at` | `timestamptz` | `text` ISO 8601 UTC | Creación |
| `updated_at` | `timestamptz` | `text` ISO 8601 UTC | Última edición (lo pone el cliente); decide los conflictos |
| `deleted_at` | `timestamptz null` | `text null` | **Borrado lógico** (nunca se borra físicamente mientras haya sync) |
| `server_version` | `bigint` | `integer null` | Lo asigna **el servidor** en cada escritura (secuencia global). Sirve de cursor para el pull |
| `sync_status` | — | `text` `pending`/`synced`/`error` | **Solo local** |
| `local_version` | — | `integer` | **Solo local**; aumenta en cada edición local |

- **Dinero:** `bigint` / `integer` en **pesos enteros**, siempre **positivo**. El signo lo da el tipo de movimiento.
- **Fechas de calendario** (fecha límite de meta, día de recurrente): `date` / `text 'YYYY-MM-DD'`.

## Diagrama

```mermaid
erDiagram
  PROFILES ||--o{ POCKETS : tiene
  PROFILES ||--o{ CATEGORIES : tiene
  PROFILES ||--o{ GOALS : tiene
  PROFILES ||--o{ TRANSACTIONS : registra
  POCKETS ||--o{ TRANSACTIONS : "origen (pocket_id)"
  POCKETS ||--o{ TRANSACTIONS : "destino (to_pocket_id)"
  CATEGORIES ||--o{ TRANSACTIONS : clasifica
  GOALS ||--o{ TRANSACTIONS : "aportes/retiros"
  CATEGORIES ||--o{ BUDGETS : limita
  RECURRING_RULES ||--o{ TRANSACTIONS : genera
  PROFILES ||--o{ QUICK_TEMPLATES : favoritos
```

## Tablas

### `profiles` (1 por usuario; `id` = `auth.users.id`)
| Columna | Tipo | Notas |
|---|---|---|
| id | uuid PK | = id de Supabase Auth |
| username | text **único** (en minúscula) | `^[a-z0-9._]{3,20}$` |
| display_name | text | |
| avatar_color | text | color de las iniciales |
| prefs | jsonb | preferencias que viajan entre dispositivos: `theme`, `ant_threshold` (umbral hormiga), `roundup` (`{mode, step, goal_id}`), `notifications` (por tipo), `reminder_time`, `avatar` (`{path}`: foto de perfil en Storage, ver 06 › Foto de perfil) |
| created_at, updated_at, server_version | | (no tiene `deleted_at`: se elimina la cuenta completa) |

> Preferencias **solo del dispositivo** (no se sincronizan): tiempo de rebloqueo, modo bolsillo activo, ocultar montos. Se guardan en la tabla local `device_settings (key, value)`.
>
> En `prefs`, `notifications` es un objeto con un interruptor por tipo (`goals`, `daily_reminder`; prendidos si no dicen `false`) y `reminder_time` es la hora del recordatorio en formato `"HH:MM"`. El recordatorio diario solo se programa cuando hay hora elegida. El modo bolsillo viene prendido y ocultar montos viene apagado.
>
> **Racha:** días seguidos en los que el usuario anotó algo, según la hora local de `created_at` (cuándo lo anotó, no la fecha del movimiento). No cuentan los movimientos borrados ni los que crea la app sola (`recurring`, `roundup`). Si hoy todavía no anotó nada, la racha de ayer se mantiene hasta que acabe el día.

### `pockets` (bolsillos)
| Columna | Tipo | Notas |
|---|---|---|
| name | text | no repetido (lo valida **solo la app**, ver nota) |
| kind | text | `cash` · `bank` · `digital_wallet` · `other` |
| icon, color | text | |
| initial_balance | bigint default 0 | |
| include_in_total | boolean default true | |
| sort_order | int | |
| archived_at | timestamptz null | |
| bank_name | text null | conexión **simulada** (HU-92): nombre del banco. Lo pone solo la API tras el código del correo |
| account_mask | text null | `•••• 1234`: solo los **últimos 4 dígitos**, nunca el número completo |
| linked_at | timestamptz null | cuándo se confirmó la conexión; null = sin conectar |

### `categories`
| Columna | Tipo | Notas |
|---|---|---|
| name | text | no repetido por tipo (lo valida **solo la app**, ver nota) |
| kind | text | `income` · `expense` |
| icon, color | text | |
| sort_order | int | |
| archived_at | timestamptz null | |

> **Nota sobre nombres únicos:** el servidor **no** impone nombres únicos en bolsillos ni categorías. Si dos celulares sin internet crean "Nequi" a la vez, una restricción `UNIQUE` rechazaría uno de los dos en la sincronización y se perdería. La app avisa al crear ("Ya tienes un bolsillo llamado Nequi") y, si aparece un duplicado tras sincronizar, ofrece **fusionarlos**. El único `UNIQUE` real es `profiles.username`, que se crea con internet.

### `goals` (metas)
| Columna | Tipo | Notas |
|---|---|---|
| name | text | |
| purpose | text null | "Para el viaje a Cartagena" |
| target_amount | bigint > 0 | |
| deadline | date null | |
| icon, color | text | |
| archived_at | timestamptz null | |

El **ahorrado** y el **estado** no se guardan: se calculan (ver abajo).

### `transactions` (movimientos)
| Columna | Tipo | Notas |
|---|---|---|
| type | text | `expense` · `income` · `transfer` · `goal_deposit` · `goal_withdrawal` |
| amount | bigint > 0 | |
| pocket_id | uuid | gasto/ingreso: el bolsillo · transferencia y aporte: **origen** · retiro: **destino** |
| to_pocket_id | uuid null | solo `transfer` (destino) |
| category_id | uuid null | obligatoria en `expense`/`income`; nula en el resto |
| goal_id | uuid null | obligatoria en `goal_deposit`/`goal_withdrawal` |
| note | text null | máx. 140 |
| occurred_at | timestamptz | cuándo pasó (editable) |
| source | text | `manual` · `quick_template` · `shortcut` · `pocket_mode` · `widget` · `voice` · `roundup` · `recurring` |
| recurring_rule_id | uuid null | |

Restricciones (`CHECK` en PG y validación Zod en `shared`): la combinación de columnas debe corresponder al `type`; `to_pocket_id <> pocket_id`.

Índices: `(user_id, occurred_at desc)`, `(user_id, server_version)`, `(user_id, category_id)`.

### `budgets` (presupuestos)
| Columna | Tipo | Notas |
|---|---|---|
| category_id | uuid | categoría de gasto |
| period | text | `weekly` · `monthly` |
| amount | bigint > 0 | |
| — | | un presupuesto activo por categoría (lo valida la app; si llegan dos por sync, se usa el de `updated_at` más reciente) |

### `quick_templates` (atajos favoritos)
| Columna | Tipo | Notas |
|---|---|---|
| label | text | "Pasaje" |
| type | text | `expense` · `income` |
| amount | bigint | |
| category_id, pocket_id | uuid | |
| sort_order | int | los 2 primeros aparecen en las acciones rápidas del ícono |

### `recurring_rules` (recurrentes)
| Columna | Tipo | Notas |
|---|---|---|
| label | text | "Arriendo" |
| type, amount, category_id, pocket_id | | como un movimiento |
| frequency | text | `daily` · `weekly` · `biweekly` · `monthly` |
| anchor_date | date | primera ocurrencia; define el día de la semana o del mes |
| end_date | date null | |
| auto_confirm | boolean | `false` = se genera como "por confirmar" |
| paused_at | timestamptz null | |

### Tablas solo locales (SQLite)
| Tabla | Uso |
|---|---|
| `sync_state` | `last_pull_cursor`, `last_sync_at`, `last_error` |
| `device_settings` | clave/valor del dispositivo |
| `pending_confirmations` | ocurrencias recurrentes por confirmar (`auto_confirm = false`) |

### Tablas solo del servidor (Fase 9)
No se sincronizan ni las lee el celular: RLS activo **sin políticas** y sin permisos para `authenticated`/`anon`; solo la API (service role).

| Tabla | Uso |
|---|---|
| `email_events` | `(user_id, kind, ref)` único: un aviso por correo se registra antes de enviarse, así nunca se repite (HU-91). `kind`: `income`, `recurring_income`, `recurring_expense`, `recurring_due`; `ref`: id del movimiento o `regla:fecha`. |
| `bank_link_codes` | Códigos de la conexión simulada (HU-92): `bank_name`, `account_mask`, `code_hash` (HMAC-SHA256, nunca el código), `attempts` (máx. 5), `expires_at` (10 min), `verified_at`. |
| `qr_links` | Entrar a la web con el QR (HU-93): `token_hash` y `browser_hash` (SHA-256, nunca el token del QR ni el secreto del navegador), `code` (6 dígitos), `browser_label`, `status` (`pending` → `scanned` → `approved`/`rejected` → `used`), `user_id` (se llena al escanear), `expires_at` (3 min). Solo la API la toca. |

## Seguridad en Postgres (RLS)
En **todas** las tablas:
```sql
alter table public.transactions enable row level security;
create policy "solo_mis_filas" on public.transactions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
```
La API además filtra por el `user_id` del token (defensa en dos capas).

## Asignación de `server_version`
```sql
create sequence public.sync_version_seq;

create or replace function public.bump_server_version() returns trigger as $$
begin
  new.server_version := nextval('public.sync_version_seq');
  return new;
end $$ language plpgsql;

-- en cada tabla sincronizable:
create trigger trg_version before insert or update on public.transactions
  for each row execute function public.bump_server_version();
```
Como la secuencia es **global y creciente**, el pull pide "todo lo que tenga `server_version` mayor que mi cursor" y nunca se salta un cambio.

---

## Cálculos derivados
Todos viven en `packages/shared/src/calc/` como funciones puras con pruebas.

### Saldo de un bolsillo
```
saldo(b) = b.initial_balance
         + Σ income   (pocket_id = b)
         − Σ expense  (pocket_id = b)
         − Σ transfer (pocket_id = b) + Σ transfer (to_pocket_id = b)
         − Σ goal_deposit (pocket_id = b) + Σ goal_withdrawal (pocket_id = b)
  (solo movimientos con deleted_at IS NULL)
```
Saldo total = Σ saldo de bolsillos con `include_in_total` y sin archivar.

### Ahorrado y estado de una meta
```
ahorrado(m) = Σ goal_deposit(m) − Σ goal_withdrawal(m)
estado:
  archivada  si archived_at
  cumplida   si ahorrado ≥ target_amount
  vencida    si deadline < hoy
  activa     en otro caso
```

### Plan de ahorro (RF-GOAL-03)
```
faltante  = max(target − ahorrado, 0)
días      = (deadline − hoy) + 1          # incluye hoy
diario    = redondearArriba100(faltante / días)
semanal   = redondearArriba100(min(faltante, faltante × 7  / días))
mensual   = redondearArriba100(min(faltante, faltante × 30 / días))
```
Ejemplo: $ 600.000 en 60 días → $ 10.000/día · $ 70.000/semana · $ 300.000/mes.
Sin fecha (RF-GOAL-04): para cada cuota sugerida (p. ej. $ 2.000, $ 5.000, $ 10.000 diarios) → `fecha = hoy + ceil(faltante / cuota) − 1`.

### Disponible hoy (RF-SMART-03)
```
base            = saldo total + gastado_hoy          # cómo empezó el día
días_restantes  = días del mes desde hoy (incluido)
comprometido    = gastos recurrentes que faltan hasta fin de mes
                + Σ metas activas con fecha: la parte de lo que les falta que cae en lo que queda del mes
                    = min(falta, ⌈falta × min(días_restantes, días_hasta_la_meta) / días_hasta_la_meta⌉)
faltante        = max(0, comprometido − base)         # el plan del mes no cabe en la plata que hay
cupo_diario     = max(0, (base − comprometido) / días_restantes)
disponible_hoy  = cupo_diario − gastado_hoy          # si es < 0 → "Hoy ya te pasaste $ X"
```

- Los montos se redondean hacia abajo al peso. "Comprometido" cuenta los gastos recurrentes **después de hoy** (el de hoy ya es un movimiento) y no cuenta los pausados.
- Las metas suponen que se ahorra lo mismo cada día hasta la fecha: si vence en 31 días y al mes le quedan 15, este mes se aparta la mitad de lo que le falta (antes se apartaba un plan de 30 días aunque el mes terminara antes). "Falta" ya descuenta los aportes, así que no se restan otra vez.
- Si hay **faltante**, la app no dice "te pasaste" (el gasto de hoy no es el problema): dice "Tus metas y pagos del mes piden $ X más de lo que tienes". Caso real de la prueba en el celular: $ 861.100 de saldo, $ 9.700 gastados y metas de $ 3.000.000 y $ 600.000 para el 16 de enero.

### Presupuestos (RF-SMART-01, RF-NOTIF-02)
```
gastado    = gastos de la categoría en la semana (lunes a domingo) o el mes actual
porcentaje = piso(gastado × 100 / límite)     # ok < 80 ≤ cuidado < 100 ≤ pasado
```
- El aviso sale una vez, en el celular donde se anotó el gasto que **cruzó** el 80 % o el 100 % (no con cada gasto siguiente). Se apaga con `prefs.notifications.budgets = false`.

### Gastos hormiga (RF-SMART-02)
```
hormiga(periodo) = gastos con amount < umbral (por defecto 10.000; `prefs.ant_threshold`)
proyección anual = total semanal × 52
```
- Se cuenta la semana actual (lunes a domingo). "Menores que" el umbral, como dicen RF-SMART-02 y HU-51: un gasto de $ 10.000 justos no es hormiga.
- El resumen del domingo a las 7 p. m. (RF-NOTIF-04) solo se programa en semanas con gastos hormiga, y su texto es general porque el total cambia hasta el domingo.

### Reportes (RF-REP-02)
- Periodo: día · semana (**lunes 00:00 a domingo 23:59**, hora local) · mes.
- **Promedio diario** = total / días transcurridos del periodo (en el periodo actual cuentan solo los días hasta hoy).
- **Comparación** = (total actual − total anterior) / total anterior. Si el periodo actual va por la mitad, se compara contra el **mismo tramo** del anterior (p. ej. lunes–miércoles contra lunes–miércoles). El tramo se cuenta en días completos, así que "hoy" se compara con todo "ayer". Si el mes anterior es más corto, se compara con el mes anterior completo. Se redondea a porcentaje entero y, si el anterior fue $ 0, no se muestra comparación.
- **Dona por categoría:** los porcentajes son enteros y siempre suman 100 % (método del residuo mayor).
- Las transferencias y los movimientos de metas **no** cuentan como ingreso ni gasto.

### Redondeo (RF-SMART-04)
```
diferencia = redondearArriba(amount, paso) − amount     # paso ∈ {500, 1000, 5000}
si diferencia = 0 → no se propone nada
```
- `prefs.roundup = { mode, step, goal_id }`. Viene apagado (`off`) y sin meta no hace nada. En modo `ask` se ofrece en el aviso de "Listo"; en `auto` el aporte (`goal_deposit`, `source = 'roundup'`) se hace solo, desde el mismo bolsillo del gasto.
- Los gastos que crea un recurrente no se redondean.

### Recurrentes sin duplicados (RF-SMART-05)
- Al abrir la app, para cada regla activa se calculan las ocurrencias desde la última generada hasta hoy.
- El `id` de cada ocurrencia es **determinista**: `uuidv5(NAMESPACE_NUMIS, rule_id + ':' + 'YYYY-MM-DD')`. Si dos celulares la generan, es **el mismo id** y el servidor solo guarda una (upsert).
- La ocurrencia se crea con `updated_at` = fecha programada (no "ahora"). Así, si el usuario la borró en otro celular, ese borrado es más reciente y **gana** en la sincronización.
- Ocurrencias que se cuentan para saber si ya existe una: también las **borradas**. Si el usuario borra un arriendo, no vuelve a aparecer.
- **Por confirmar** (`auto_confirm = false`): la ocurrencia queda en `pending_confirmations` (solo local). "Sí, ya lo pagué" crea el movimiento, con el monto real si cambió. "Esta vez no" crea el movimiento ya borrado, con el mismo id: así viaja al otro celular y allá también desaparece de pendientes.
- **Pausar** detiene la generación. **Reanudar** mueve `anchor_date` a la próxima fecha: lo que cayó durante la pausa no se cobra.
- **Editar** cambia solo lo que viene. Si cambian la frecuencia o el día, `anchor_date` pasa a la próxima fecha, para no generar fechas pasadas con el nuevo calendario. Los movimientos ya creados conservan su monto.
- Un recurrente mensual del 31 cae el último día de los meses cortos (28 o 29 de febrero) y vuelve al 31 en los meses que lo tienen.
