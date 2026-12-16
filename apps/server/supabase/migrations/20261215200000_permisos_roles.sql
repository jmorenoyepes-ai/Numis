-- Permisos de los roles de Supabase sobre las tablas de Numis.
-- Los proyectos nuevos de Supabase ya no los conceden solos sobre "public".
--
-- service_role: lo usa solo apps/server (clave secreta). Salta RLS.
-- authenticated: usuario con sesión. RLS (solo_mis_filas) limita a sus filas.
--   Sin DELETE: en tablas sincronizables solo hay borrado lógico (deleted_at).
-- anon: sin acceso a las tablas.

grant usage on schema public to service_role, authenticated;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

grant select, insert, update on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Tablas y secuencias que se creen después heredan lo mismo.
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to service_role;
alter default privileges in schema public
  grant select, insert, update on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
