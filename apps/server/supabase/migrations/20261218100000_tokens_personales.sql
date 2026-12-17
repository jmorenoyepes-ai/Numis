-- Tokens personales (HU-81, docs/15 › B1): el servidor MCP de Numis, que corre en el
-- computador del usuario, lee sus finanzas con un token que el usuario genera en la web.
--
-- - Se guarda solo el hash SHA-256 del token, nunca el token: se muestra una sola vez.
-- - No es una tabla sincronizable: no viaja a los celulares y se revoca con revoked_at.
-- - Solo la usa el servidor (service_role). Los usuarios con sesión no la leen ni escriben
--   directamente: RLS activado sin políticas y sin permisos para authenticated/anon.

create table public.personal_tokens (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

create index personal_tokens_user_idx on public.personal_tokens (user_id);

alter table public.personal_tokens enable row level security;
revoke all on public.personal_tokens from authenticated, anon;
grant select, insert, update on public.personal_tokens to service_role;
