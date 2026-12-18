-- Fase 10 · Entrar a la web con el QR del celular, como WhatsApp Web (HU-93, RF-QR-01..04).
-- La web pide un QR; el celular con sesión lo escanea (o escribe el código de 6 dígitos) y
-- confirma; solo entonces el navegador que lo pidió recibe la sesión. Un solo uso, 3 minutos.
-- Solo la API (service_role) toca esta tabla: RLS activo, sin políticas ni permisos para
-- authenticated/anon.

create table public.qr_links (
  id            uuid primary key,
  -- sha256 del token que va dentro del QR (nunca el token).
  token_hash    text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  -- sha256 del secreto que guarda el navegador en una cookie httpOnly: solo él recibe la sesión.
  browser_hash  text not null check (browser_hash ~ '^[0-9a-f]{64}$'),
  code          text not null check (code ~ '^[0-9]{6}$'),
  browser_label text not null check (char_length(browser_label) between 1 and 60),
  status        text not null default 'pending'
                check (status in ('pending', 'scanned', 'approved', 'rejected', 'used')),
  -- Quién escaneó: se llena al escanear, nunca lo manda el navegador.
  user_id       uuid references auth.users (id) on delete cascade,
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null,
  scanned_at    timestamptz,
  decided_at    timestamptz,
  check ((status = 'pending') = (user_id is null))
);
-- El código escrito a mano se busca entre los QR vivos.
create index qr_links_code_idx on public.qr_links (code, expires_at desc) where status = 'pending';
alter table public.qr_links enable row level security;
revoke all on public.qr_links from authenticated, anon;
grant select, insert, update, delete on public.qr_links to service_role;
