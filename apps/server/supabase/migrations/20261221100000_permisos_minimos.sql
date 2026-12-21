-- Permisos mínimos para el lanzamiento (RNF-08).
-- Supabase concede por defecto TRUNCATE, TRIGGER y REFERENCES sobre las tablas nuevas de
-- "public" a anon y authenticated. TRUNCATE no respeta RLS. La API no lo expone, pero se
-- quitan para que quede como dice 20261215200000_permisos_roles.sql:
--   anon: sin acceso; authenticated: solo select, insert y update (y RLS).
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke truncate, trigger, references on all tables in schema public from authenticated;

alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke truncate, trigger, references on tables from authenticated;
