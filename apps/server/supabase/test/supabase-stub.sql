-- Imita lo mínimo de Supabase para probar las migraciones con PGlite (Postgres en WASM).
-- Solo para pruebas: NO se ejecuta en Supabase.
create schema if not exists auth;
create table auth.users (id uuid primary key);
create role authenticated nologin;
create role anon nologin;
create role service_role nologin bypassrls;
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;

-- Storage (solo las columnas que usan las migraciones).
create schema if not exists storage;
create table if not exists storage.buckets (
  id text primary key,
  name text not null,
  public boolean default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);

-- Lo que Supabase concede por defecto en "public" a los roles de la API (visto en numis-dev).
alter default privileges in schema public grant references, trigger, truncate on tables to anon, authenticated;
