-- Numis · sincronización (docs/06): push con "gana el más reciente" y pull por cursor.
-- Las llama la API con la clave de servidor; p_user siempre sale del token, nunca del cuerpo.

-- ── Push ────────────────────────────────────────────────────────────────
-- Recibe [{table, row}] ya validados por la API y devuelve un resultado por fila:
--   accepted (con su server_version) · conflict (con la fila del servidor) · invalid (con el motivo).
-- Cada fila va en su propia subtransacción: si una falla, las demás siguen.
create or replace function public.sync_push(p_user uuid, p_changes jsonb)
returns jsonb
language plpgsql
set search_path = public, pg_temp
as $$
declare
  change   jsonb;
  t        text;
  r        jsonb;
  cols     text;
  sv       bigint;
  existing jsonb;
  results  jsonb := '[]'::jsonb;
begin
  -- Un push a la vez por usuario: así sus server_version se confirman en orden y
  -- el cursor del pull nunca se salta una fila que todavía no se había confirmado.
  perform pg_advisory_xact_lock(hashtextextended(p_user::text, 0));
  -- Las llaves foráneas se revisan fila por fila para poder marcar solo esa como inválida.
  set constraints all immediate;

  for change in select value from jsonb_array_elements(p_changes) loop
    t := change->>'table';
    r := change->'row';
    sv := null;
    existing := null;
    begin
      if t is null or t not in ('profiles', 'pockets', 'categories', 'goals', 'recurring_rules',
                                'quick_templates', 'budgets', 'transactions') then
        raise exception 'Tabla desconocida';
      end if;

      -- Reloj del celular adelantado más de 5 min: se usa la hora del servidor.
      if (r->>'updated_at')::timestamptz > now() + interval '5 minutes' then
        r := r || jsonb_build_object('updated_at', now());
      end if;

      if t = 'profiles' then
        -- El perfil se crea al registrarse; aquí solo cambia lo editable (el usuario no).
        if (r->>'id')::uuid is distinct from p_user then
          raise exception 'Solo puedes cambiar tu propio perfil';
        end if;
        update public.profiles
           set display_name = r->>'display_name',
               avatar_color = r->>'avatar_color',
               prefs        = r->'prefs',
               updated_at   = (r->>'updated_at')::timestamptz
         where id = p_user and updated_at < (r->>'updated_at')::timestamptz
        returning server_version into sv;
      else
        r := r || jsonb_build_object('user_id', p_user, 'server_version', 0);
        select string_agg(format('%1$I = excluded.%1$I', a.attname), ', ' order by a.attnum)
          into cols
          from pg_attribute a
         where a.attrelid = format('public.%I', t)::regclass
           and a.attnum > 0 and not a.attisdropped
           and a.attname not in ('id', 'user_id', 'created_at', 'server_version');
        -- Nueva → se inserta. Existente → solo si es de este usuario y llega más reciente.
        execute format(
          'insert into public.%1$I as cur
             select * from jsonb_populate_record(null::public.%1$I, $1)
           on conflict (id) do update set %2$s
             where cur.user_id = $2 and excluded.updated_at > cur.updated_at
           returning server_version', t, cols)
          into sv using r, p_user;
      end if;

      if sv is not null then
        results := results || jsonb_build_object('id', r->>'id', 'status', 'accepted', 'serverVersion', sv);
      else
        if t = 'profiles' then
          select to_jsonb(p) into existing from public.profiles p where p.id = p_user;
        else
          execute format('select to_jsonb(x) from public.%I x where x.id = $1 and x.user_id = $2', t)
            into existing using (r->>'id')::uuid, p_user;
        end if;
        -- Un id de otro usuario se trata como inexistente (no se revela nada).
        if existing is null then
          raise exception 'Ese registro no existe';
        end if;
        results := results || jsonb_build_object('id', r->>'id', 'status', 'conflict', 'serverRow', existing);
      end if;
    exception when others then
      results := results || jsonb_build_object('id', coalesce(r->>'id', ''), 'status', 'invalid', 'reason', sqlerrm);
    end;
  end loop;
  return results;
end $$;

-- ── Pull ────────────────────────────────────────────────────────────────
-- Filas del usuario con server_version > p_cursor (borradas incluidas), en orden ascendente.
create or replace function public.sync_pull(p_user uuid, p_cursor bigint, p_limit integer)
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_agg(jsonb_build_object('table', u.tbl, 'row', u.r) order by u.sv), '[]'::jsonb)
  from (
    select * from (
      (select 'profiles' tbl, to_jsonb(x) r, x.server_version sv from public.profiles x
        where x.id = p_user and x.server_version > p_cursor order by x.server_version limit p_limit)
      union all
      (select 'pockets', to_jsonb(x), x.server_version from public.pockets x
        where x.user_id = p_user and x.server_version > p_cursor order by x.server_version limit p_limit)
      union all
      (select 'categories', to_jsonb(x), x.server_version from public.categories x
        where x.user_id = p_user and x.server_version > p_cursor order by x.server_version limit p_limit)
      union all
      (select 'goals', to_jsonb(x), x.server_version from public.goals x
        where x.user_id = p_user and x.server_version > p_cursor order by x.server_version limit p_limit)
      union all
      (select 'recurring_rules', to_jsonb(x), x.server_version from public.recurring_rules x
        where x.user_id = p_user and x.server_version > p_cursor order by x.server_version limit p_limit)
      union all
      (select 'quick_templates', to_jsonb(x), x.server_version from public.quick_templates x
        where x.user_id = p_user and x.server_version > p_cursor order by x.server_version limit p_limit)
      union all
      (select 'budgets', to_jsonb(x), x.server_version from public.budgets x
        where x.user_id = p_user and x.server_version > p_cursor order by x.server_version limit p_limit)
      union all
      (select 'transactions', to_jsonb(x), x.server_version from public.transactions x
        where x.user_id = p_user and x.server_version > p_cursor order by x.server_version limit p_limit)
    ) todas
    order by sv
    limit p_limit
  ) u;
$$;

-- Solo la API (clave de servidor) puede llamarlas: si no, cualquiera podría pasar otro p_user.
revoke execute on function public.sync_push(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.sync_pull(uuid, bigint, integer) from public, anon, authenticated;
grant execute on function public.sync_push(uuid, jsonb) to service_role;
grant execute on function public.sync_pull(uuid, bigint, integer) to service_role;
