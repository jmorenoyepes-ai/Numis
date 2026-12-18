-- Fase 9 (docs/02 › 1.14): avisos por correo (HU-91) y conexión simulada de bancos (HU-92).
--
-- email_events y bank_link_codes no son sincronizables ni los lee el celular: solo la API
-- (service_role). RLS activo sin políticas y sin permisos para authenticated/anon (los
-- permisos por defecto de 20261215200000 se quitan a mano).

-- ── Avisos ya enviados: nunca el mismo correo dos veces (RF-MAIL-03) ─────────────────
create table public.email_events (
  user_id    uuid not null references auth.users (id) on delete cascade,
  kind       text not null check (char_length(kind) between 1 and 40),
  ref        text not null check (char_length(ref) between 1 and 100),
  created_at timestamptz not null default now(),
  primary key (user_id, kind, ref)
);
alter table public.email_events enable row level security;
revoke all on public.email_events from authenticated, anon;
grant select, insert on public.email_events to service_role;

-- ── Bolsillo de banco conectado (simulado). Viaja con la sincronización ─────────────
-- Solo los últimos 4 dígitos ("•••• 1234"); nunca el número completo ni claves.
alter table public.pockets
  add column bank_name    text check (bank_name is null or char_length(bank_name) between 1 and 40),
  add column account_mask text check (account_mask is null or account_mask ~ '^•••• [0-9]{4}$'),
  add column linked_at    timestamptz;

-- ── Códigos de verificación enviados al correo (RF-BANK-02) ─────────────────────────
create table public.bank_link_codes (
  id           uuid primary key,
  user_id      uuid not null references auth.users (id) on delete cascade,
  pocket_id    uuid not null references public.pockets (id) on delete cascade,
  bank_name    text not null check (char_length(bank_name) between 1 and 40),
  account_mask text not null check (account_mask ~ '^•••• [0-9]{4}$'),
  code_hash    text not null check (code_hash ~ '^[0-9a-f]{64}$'),
  attempts     integer not null default 0 check (attempts between 0 and 5),
  expires_at   timestamptz not null,
  verified_at  timestamptz,
  created_at   timestamptz not null default now()
);
create index bank_link_codes_user_idx on public.bank_link_codes (user_id, created_at desc);
alter table public.bank_link_codes enable row level security;
revoke all on public.bank_link_codes from authenticated, anon;
grant select, insert, update on public.bank_link_codes to service_role;
