-- ============================================================================
-- PETXANTE — Nombre visible del jugador a partir del usuario de la cuenta
-- ============================================================================
-- Las cuentas se crean con nombre de usuario y contraseña (sin correo real):
-- el cliente sintetiza <usuario>@petxante.local para Supabase Auth y guarda
-- `nombre_usuario` en user_metadata. El ranking y las estadísticas deben
-- mostrar ese nombre de usuario, no el nombre por defecto de la partida ni el
-- correo interno.
--
-- Se resuelve con un trigger BEFORE INSERT OR UPDATE sobre public.partidas:
-- cualquier guardado (incluido guardar_partida) fija jugador_nombre con el
-- nombre de usuario del JWT, que no puede falsificarse desde el navegador.
-- ============================================================================

create or replace function public.partidas_nombre_jugador()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_usuario text;
begin
  v_usuario := nullif(trim(auth.jwt() -> 'user_metadata' ->> 'nombre_usuario'), '');
  if v_usuario is not null then
    new.jugador_nombre := left(v_usuario, 40);
  end if;
  return new;
end;
$$;

comment on function public.partidas_nombre_jugador() is
  'Fija partidas.jugador_nombre con el nombre de usuario de la cuenta (auth.users.user_metadata.nombre_usuario).';

drop trigger if exists trg_partidas_nombre_jugador on public.partidas;
create trigger trg_partidas_nombre_jugador
  before insert or update on public.partidas
  for each row execute function public.partidas_nombre_jugador();

-- Rellena las partidas ya guardadas cuyo usuario tenga nombre_usuario.
update public.partidas p
set jugador_nombre = left(trim(u.raw_user_meta_data ->> 'nombre_usuario'), 40)
from auth.users u
where u.id = p.id
  and nullif(trim(u.raw_user_meta_data ->> 'nombre_usuario'), '') is not null;

notify pgrst, 'reload schema';
