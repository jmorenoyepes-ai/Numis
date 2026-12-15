-- Numis · esquema inicial (docs/05-modelo-de-datos.md)
-- Tablas sincronizables, seguridad por usuario (RLS) y server_version para el pull (docs/06).
-- Reglas: dinero en enteros positivos (pesos), borrado lógico con deleted_at,
-- ids generados en el celular, nombres repetidos permitidos (la app los valida).

-- ── Versión global para el cursor de sincronización ─────────────────────
create sequence if not exists public.sync_version_seq;

create or replace function public.bump_server_version() returns trigger
language plpgsql as $$
begin
  new.server_version := nextval('public.sync_version_seq');
  return new;
end $$;

-- ── profiles (1 por usuario) ────────────────────────────────────────────
create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  username       text not null unique
                 check (username ~ '^[a-z0-9._]{3,20}$'),
  display_name   text not null check (char_length(display_name) between 1 and 40),
  avatar_color   text not null default '#B5562F' check (avatar_color ~ '^#[0-9A-Fa-f]{6}$'),
  prefs          jsonb not null default '{}'::jsonb,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  server_version bigint not null default 0
);

-- ── pockets (bolsillos) ─────────────────────────────────────────────────
create table public.pockets (
  id               uuid primary key,
  user_id          uuid not null references auth.users (id) on delete cascade,
  name             text not null check (char_length(name) between 1 and 40),
  kind             text not null check (kind in ('cash', 'bank', 'digital_wallet', 'other')),
  icon             text not null,
  color            text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  initial_balance  bigint not null default 0 check (initial_balance between 0 and 999999999999),
  include_in_total boolean not null default true,
  sort_order       integer not null default 0,
  archived_at      timestamptz,
  created_at       timestamptz not null,
  updated_at       timestamptz not null,
  deleted_at       timestamptz,
  server_version   bigint not null default 0
);

-- ── categories ──────────────────────────────────────────────────────────
create table public.categories (
  id             uuid primary key,
  user_id        uuid not null references auth.users (id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 40),
  kind           text not null check (kind in ('income', 'expense')),
  icon           text not null,
  color          text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  sort_order     integer not null default 0,
  archived_at    timestamptz,
  created_at     timestamptz not null,
  updated_at     timestamptz not null,
  deleted_at     timestamptz,
  server_version bigint not null default 0
);

-- ── goals (metas) ───────────────────────────────────────────────────────
create table public.goals (
  id             uuid primary key,
  user_id        uuid not null references auth.users (id) on delete cascade,
  name           text not null check (char_length(name) between 1 and 40),
  purpose        text check (char_length(purpose) <= 140),
  target_amount  bigint not null check (target_amount between 1 and 999999999999),
  deadline       date,
  icon           text not null,
  color          text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  archived_at    timestamptz,
  created_at     timestamptz not null,
  updated_at     timestamptz not null,
  deleted_at     timestamptz,
  server_version bigint not null default 0
);

-- ── recurring_rules (recurrentes) ───────────────────────────────────────
create table public.recurring_rules (
  id             uuid primary key,
  user_id        uuid not null references auth.users (id) on delete cascade,
  label          text not null check (char_length(label) between 1 and 40),
  type           text not null check (type in ('expense', 'income')),
  amount         bigint not null check (amount between 1 and 999999999999),
  category_id    uuid not null references public.categories (id) deferrable initially deferred,
  pocket_id      uuid not null references public.pockets (id) deferrable initially deferred,
  frequency      text not null check (frequency in ('daily', 'weekly', 'biweekly', 'monthly')),
  anchor_date    date not null,
  end_date       date check (end_date is null or end_date >= anchor_date),
  auto_confirm   boolean not null default true,
  paused_at      timestamptz,
  created_at     timestamptz not null,
  updated_at     timestamptz not null,
  deleted_at     timestamptz,
  server_version bigint not null default 0
);

-- ── quick_templates (atajos favoritos) ──────────────────────────────────
create table public.quick_templates (
  id             uuid primary key,
  user_id        uuid not null references auth.users (id) on delete cascade,
  label          text not null check (char_length(label) between 1 and 40),
  type           text not null check (type in ('expense', 'income')),
  amount         bigint not null check (amount between 1 and 999999999999),
  category_id    uuid not null references public.categories (id) deferrable initially deferred,
  pocket_id      uuid not null references public.pockets (id) deferrable initially deferred,
  sort_order     integer not null default 0,
  created_at     timestamptz not null,
  updated_at     timestamptz not null,
  deleted_at     timestamptz,
  server_version bigint not null default 0
);

-- ── budgets (presupuestos) ──────────────────────────────────────────────
create table public.budgets (
  id             uuid primary key,
  user_id        uuid not null references auth.users (id) on delete cascade,
  category_id    uuid not null references public.categories (id) deferrable initially deferred,
  period         text not null check (period in ('weekly', 'monthly')),
  amount         bigint not null check (amount between 1 and 999999999999),
  created_at     timestamptz not null,
  updated_at     timestamptz not null,
  deleted_at     timestamptz,
  server_version bigint not null default 0
);

-- ── transactions (movimientos) ──────────────────────────────────────────
create table public.transactions (
  id                uuid primary key,
  user_id           uuid not null references auth.users (id) on delete cascade,
  type              text not null
                    check (type in ('expense', 'income', 'transfer', 'goal_deposit', 'goal_withdrawal')),
  amount            bigint not null check (amount between 1 and 999999999999),
  pocket_id         uuid not null references public.pockets (id) deferrable initially deferred,
  to_pocket_id      uuid references public.pockets (id) deferrable initially deferred,
  category_id       uuid references public.categories (id) deferrable initially deferred,
  goal_id           uuid references public.goals (id) deferrable initially deferred,
  note              text check (char_length(note) <= 140),
  occurred_at       timestamptz not null,
  source            text not null check (source in (
                      'manual', 'quick_template', 'shortcut', 'pocket_mode',
                      'widget', 'voice', 'roundup', 'recurring')),
  recurring_rule_id uuid references public.recurring_rules (id) deferrable initially deferred,
  created_at        timestamptz not null,
  updated_at        timestamptz not null,
  deleted_at        timestamptz,
  server_version    bigint not null default 0,
  -- Qué columnas aplican según el tipo (igual que transactionSchema en @numis/shared).
  constraint transactions_category_by_type check (
    (type in ('expense', 'income')) = (category_id is not null)),
  constraint transactions_transfer_target check (
    (type = 'transfer') = (to_pocket_id is not null)
    and (to_pocket_id is null or to_pocket_id <> pocket_id)),
  constraint transactions_goal_by_type check (
    (type in ('goal_deposit', 'goal_withdrawal')) = (goal_id is not null))
);

-- ── Índices ─────────────────────────────────────────────────────────────
create index transactions_user_occurred_idx on public.transactions (user_id, occurred_at desc);
create index transactions_user_category_idx on public.transactions (user_id, category_id);

do $$
declare t text;
begin
  foreach t in array array['profiles', 'pockets', 'categories', 'goals', 'recurring_rules',
                           'quick_templates', 'budgets', 'transactions']
  loop
    -- Cursor del pull: "todo lo de este usuario con server_version > N".
    if t = 'profiles' then
      execute format('create index %1$s_version_idx on public.%1$I (id, server_version)', t);
    else
      execute format('create index %1$s_user_version_idx on public.%1$I (user_id, server_version)', t);
    end if;

    -- server_version nuevo en cada inserción o actualización.
    execute format(
      'create trigger %1$s_bump_version before insert or update on public.%1$I
         for each row execute function public.bump_server_version()', t);

    -- Seguridad por usuario: segunda barrera además del filtro de la API (docs/08).
    execute format('alter table public.%I enable row level security', t);
    if t = 'profiles' then
      execute format(
        'create policy solo_mis_filas on public.%I for all to authenticated
           using (id = (select auth.uid())) with check (id = (select auth.uid()))', t);
    else
      execute format(
        'create policy solo_mis_filas on public.%I for all to authenticated
           using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    end if;
  end loop;
end $$;
