-- ============================================================================
-- PETXANTE — Esquema inicial de Supabase local (fase 5: nube y multijugador)
-- ============================================================================
-- Modelo:
--   * Una fila en `partidas` por jugador (id = auth.users.id).
--   * `partidas.datos` guarda el snapshot JSON completo de la partida (esquema
--     v3, el mismo que usa localStorage). Es lo que devuelve `cargar_partida`.
--   * El resto de tablas son proyecciones normalizadas del snapshot, escritas
--     en la misma transacción por `guardar_partida`: sirven para estadísticas,
--     consultas y mecánicas multijugador (ranking, presencia, etc.).
--   * RLS: cada jugador solo ve y modifica sus filas. La vista
--     `ranking_jugadores` expone solo columnas públicas (sin ubicación).
--   * El navegador usa la clave anónima; nunca la service_role.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tablas
-- ----------------------------------------------------------------------------

create table if not exists public.partidas (
  id uuid primary key references auth.users (id) on delete cascade,
  jugador_nombre text not null default 'Peregrino',
  oro integer not null default 0 check (oro >= 0),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  esquema integer not null default 3,
  version text not null default '0.10.0',
  ajustes jsonb not null default '{}'::jsonb,
  ubicacion jsonb,
  mundo_fecha date,
  -- Estadísticas extraídas de la memoria de Nimbu (contadores de combate).
  victorias integer not null default 0 check (victorias >= 0),
  derrotas integer not null default 0 check (derrotas >= 0),
  huidos integer not null default 0 check (huidos >= 0),
  jefes_derrotados integer not null default 0 check (jefes_derrotados >= 0),
  -- Snapshot completo de la partida (mismo formato que localStorage, v3).
  datos jsonb not null default '{}'::jsonb
);

comment on table public.partidas is
  'Una fila por jugador. `datos` es la partida completa (esquema v3); las demás columnas son proyecciones para estadísticas y multijugador.';

create table if not exists public.nimbu_estado (
  jugador_id uuid primary key references public.partidas (id) on delete cascade,
  especie text not null default 'nimbu',
  nombre text not null default 'Nimbu',
  nivel integer not null default 1 check (nivel >= 1),
  xp integer not null default 0 check (xp >= 0),
  puntos_habilidad integer not null default 0 check (puntos_habilidad >= 0),
  entrenamiento integer not null default 0 check (entrenamiento >= 0),
  salud integer not null default 0 check (salud >= 0),
  habilidades text[] not null default '{}'::text[],
  habilidades_aprendidas text[] not null default '{}'::text[],
  habilidades_rechazadas text[] not null default '{}'::text[],
  evoluciones jsonb not null default '[]'::jsonb,
  obediencia jsonb not null default '{}'::jsonb,
  ritmo jsonb not null default '{}'::jsonb,
  actividad jsonb not null default '{}'::jsonb,
  personalidad jsonb not null default '{}'::jsonb,
  actualizado timestamptz not null default now()
);

comment on table public.nimbu_estado is
  'Estado del compañero Nimbu: nivel, XP, salud, habilidades, obediencia, ritmo, actividad y personalidad.';

create table if not exists public.nimbu_memoria (
  jugador_id uuid not null references public.partidas (id) on delete cascade,
  orden integer not null check (orden >= 0),
  tipo text not null,
  evento jsonb not null,
  primary key (jugador_id, orden)
);

comment on table public.nimbu_memoria is
  'Memoria episódica de Nimbu (máx. 320 eventos, en orden). Base de la IA conductual.';

create index if not exists nimbu_memoria_jugador_tipo_idx
  on public.nimbu_memoria (jugador_id, tipo);

create table if not exists public.criaturas (
  id uuid primary key default gen_random_uuid(),
  jugador_id uuid not null references public.partidas (id) on delete cascade,
  especie text not null,
  nivel integer not null default 1 check (nivel >= 1),
  afinidad integer not null default 0,
  rasgos jsonb not null default '{}'::jsonb,
  creado timestamptz not null default now()
);

comment on table public.criaturas is
  'Criaturas adoptadas o capturadas por el jugador (base para el multijugador y el RPG avanzado).';

create table if not exists public.inventario (
  jugador_id uuid not null references public.partidas (id) on delete cascade,
  objeto_id text not null,
  cantidad integer not null check (cantidad > 0),
  primary key (jugador_id, objeto_id)
);

create table if not exists public.equipamiento (
  jugador_id uuid not null references public.partidas (id) on delete cascade,
  criatura text not null default 'nimbu',
  espacio text not null check (
    espacio in ('cabeza', 'parte_superior', 'parte_inferior', 'amuleto', 'arma', 'accesorio')
  ),
  objeto_id text not null,
  primary key (jugador_id, criatura, espacio)
);

create table if not exists public.jefes_derrotados (
  jugador_id uuid not null references public.partidas (id) on delete cascade,
  jefe_id text not null,
  primera timestamptz not null default now(),
  victorias integer not null default 1 check (victorias >= 1),
  primary key (jugador_id, jefe_id)
);

create table if not exists public.mundo_encuentros (
  jugador_id uuid not null references public.partidas (id) on delete cascade,
  fecha date not null,
  encuentro_id text not null,
  datos jsonb not null default '{}'::jsonb,
  primary key (jugador_id, fecha, encuentro_id)
);

create table if not exists public.historial_eventos (
  id bigint generated always as identity primary key,
  jugador_id uuid not null references public.partidas (id) on delete cascade,
  tipo text not null,
  detalle jsonb not null default '{}'::jsonb,
  fecha timestamptz not null default now()
);

comment on table public.historial_eventos is
  'Registro de eventos relevantes (evolución, victoria de jefe, subidas de nivel…) para auditoría y estadísticas.';

create index if not exists historial_eventos_jugador_fecha_idx
  on public.historial_eventos (jugador_id, fecha desc);

-- ----------------------------------------------------------------------------
-- 2. RLS: cada jugador solo accede a sus propias filas
-- ----------------------------------------------------------------------------

alter table public.partidas enable row level security;
alter table public.nimbu_estado enable row level security;
alter table public.nimbu_memoria enable row level security;
alter table public.criaturas enable row level security;
alter table public.inventario enable row level security;
alter table public.equipamiento enable row level security;
alter table public.jefes_derrotados enable row level security;
alter table public.mundo_encuentros enable row level security;
alter table public.historial_eventos enable row level security;

drop policy if exists "partidas_propias" on public.partidas;
create policy "partidas_propias" on public.partidas
  for all to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "nimbu_estado_propio" on public.nimbu_estado;
create policy "nimbu_estado_propio" on public.nimbu_estado
  for all to authenticated
  using ((select auth.uid()) = jugador_id)
  with check ((select auth.uid()) = jugador_id);

drop policy if exists "nimbu_memoria_propia" on public.nimbu_memoria;
create policy "nimbu_memoria_propia" on public.nimbu_memoria
  for all to authenticated
  using ((select auth.uid()) = jugador_id)
  with check ((select auth.uid()) = jugador_id);

drop policy if exists "criaturas_propias" on public.criaturas;
create policy "criaturas_propias" on public.criaturas
  for all to authenticated
  using ((select auth.uid()) = jugador_id)
  with check ((select auth.uid()) = jugador_id);

drop policy if exists "inventario_propio" on public.inventario;
create policy "inventario_propio" on public.inventario
  for all to authenticated
  using ((select auth.uid()) = jugador_id)
  with check ((select auth.uid()) = jugador_id);

drop policy if exists "equipamiento_propio" on public.equipamiento;
create policy "equipamiento_propio" on public.equipamiento
  for all to authenticated
  using ((select auth.uid()) = jugador_id)
  with check ((select auth.uid()) = jugador_id);

drop policy if exists "jefes_derrotados_propios" on public.jefes_derrotados;
create policy "jefes_derrotados_propios" on public.jefes_derrotados
  for all to authenticated
  using ((select auth.uid()) = jugador_id)
  with check ((select auth.uid()) = jugador_id);

drop policy if exists "mundo_encuentros_propios" on public.mundo_encuentros;
create policy "mundo_encuentros_propios" on public.mundo_encuentros
  for all to authenticated
  using ((select auth.uid()) = jugador_id)
  with check ((select auth.uid()) = jugador_id);

drop policy if exists "historial_eventos_propio" on public.historial_eventos;
create policy "historial_eventos_propio" on public.historial_eventos
  for all to authenticated
  using ((select auth.uid()) = jugador_id)
  with check ((select auth.uid()) = jugador_id);

-- ----------------------------------------------------------------------------
-- 3. Permisos: anon no toca tablas; authenticated sí (con RLS por encima)
-- ----------------------------------------------------------------------------

revoke all on table
  public.partidas,
  public.nimbu_estado,
  public.nimbu_memoria,
  public.criaturas,
  public.inventario,
  public.equipamiento,
  public.jefes_derrotados,
  public.mundo_encuentros,
  public.historial_eventos
  from anon, public;

grant select, insert, update, delete on table
  public.partidas,
  public.nimbu_estado,
  public.nimbu_memoria,
  public.criaturas,
  public.inventario,
  public.equipamiento,
  public.jefes_derrotados,
  public.mundo_encuentros,
  public.historial_eventos
  to authenticated;

grant usage, select on all sequences in schema public to authenticated;

-- ----------------------------------------------------------------------------
-- 4. guardar_partida(p_datos): upsert transaccional del snapshot completo
-- ----------------------------------------------------------------------------
-- El cliente envía la partida tal cual la guarda en localStorage (esquema v3).
-- La función extrae las columnas y proyecciones normalizadas. Solo escribe la
-- partida del usuario autenticado (auth.uid()).
-- ----------------------------------------------------------------------------

create or replace function public.guardar_partida(p_datos jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_nimbu jsonb;
  v_memoria jsonb;
  v_contadores jsonb;
  v_inv jsonb;
  v_objetos jsonb;
  v_mundo jsonb;
  v_equipo jsonb;
  v_jefes jsonb;
  v_fecha date;
  v_creado timestamptz;
  v_actualizado timestamptz;
  v_espacios text[] := array['cabeza', 'parte_superior', 'parte_inferior', 'amuleto', 'arma', 'accesorio'];
begin
  if v_uid is null then
    raise exception 'autenticacion_requerida' using errcode = '28000';
  end if;
  if p_datos is null or jsonb_typeof(p_datos) <> 'object' then
    raise exception 'partida_invalida' using errcode = '22023';
  end if;

  v_nimbu := case when jsonb_typeof(p_datos->'nimbu') = 'object' then p_datos->'nimbu' else '{}'::jsonb end;
  v_memoria := case when jsonb_typeof(v_nimbu->'memoria') = 'object' then v_nimbu->'memoria' else '{}'::jsonb end;
  v_contadores := case when jsonb_typeof(v_memoria->'contadores') = 'object' then v_memoria->'contadores' else '{}'::jsonb end;
  v_inv := case when jsonb_typeof(p_datos->'inventario') = 'object' then p_datos->'inventario' else '{}'::jsonb end;
  v_objetos := case when jsonb_typeof(v_inv->'objetos') = 'object' then v_inv->'objetos' else '{}'::jsonb end;
  v_mundo := case when jsonb_typeof(p_datos->'mundo') = 'object' then p_datos->'mundo' else '{}'::jsonb end;
  v_equipo := case when jsonb_typeof(v_nimbu->'equipo') = 'object' then v_nimbu->'equipo' else '{}'::jsonb end;
  v_jefes := case when jsonb_typeof(p_datos->'jefesDerrotados') = 'object' then p_datos->'jefesDerrotados' else '{}'::jsonb end;

  v_creado := case
    when (p_datos->>'creado') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' then (p_datos->>'creado')::timestamptz
    else now()
  end;
  v_actualizado := case
    when (p_datos->>'actualizado') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T' then (p_datos->>'actualizado')::timestamptz
    else now()
  end;
  v_fecha := case
    when (v_mundo->>'fecha') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then (v_mundo->>'fecha')::date
    else null
  end;

  -- 4.1 Partida (snapshot + columnas de estadística)
  insert into public.partidas as p (
    id, jugador_nombre, oro, creado, actualizado, esquema, version, ajustes, ubicacion,
    mundo_fecha, victorias, derrotas, huidos, jefes_derrotados, datos
  )
  values (
    v_uid,
    coalesce(nullif(p_datos->'jugador'->>'nombre', ''), 'Peregrino'),
    greatest(0, coalesce((v_inv->>'oro')::int, 0)),
    v_creado,
    v_actualizado,
    coalesce((p_datos->>'esquema')::int, 3),
    coalesce(nullif(p_datos->>'version', ''), '0.10.0'),
    case when jsonb_typeof(p_datos->'ajustes') = 'object' then p_datos->'ajustes' else '{}'::jsonb end,
    case when jsonb_typeof(p_datos->'jugador'->'ubicacion') = 'object' then p_datos->'jugador'->'ubicacion' else null end,
    v_fecha,
    greatest(0, coalesce((v_contadores->>'combate_ganado')::int, 0)),
    greatest(0, coalesce((v_contadores->>'combate_perdido')::int, 0)),
    greatest(0, coalesce((v_contadores->>'combate_huido')::int, 0)),
    (select count(*)::int from jsonb_object_keys(v_jefes)),
    p_datos
  )
  on conflict (id) do update set
    jugador_nombre = excluded.jugador_nombre,
    oro = excluded.oro,
    creado = excluded.creado,
    actualizado = excluded.actualizado,
    esquema = excluded.esquema,
    version = excluded.version,
    ajustes = excluded.ajustes,
    ubicacion = excluded.ubicacion,
    mundo_fecha = excluded.mundo_fecha,
    victorias = excluded.victorias,
    derrotas = excluded.derrotas,
    huidos = excluded.huidos,
    jefes_derrotados = excluded.jefes_derrotados,
    datos = excluded.datos;

  -- 4.2 Compañero
  insert into public.nimbu_estado as n (
    jugador_id, especie, nombre, nivel, xp, puntos_habilidad, entrenamiento, salud,
    habilidades, habilidades_aprendidas, habilidades_rechazadas, evoluciones,
    obediencia, ritmo, actividad, personalidad, actualizado
  )
  values (
    v_uid,
    coalesce(nullif(v_nimbu->>'especie', ''), 'nimbu'),
    coalesce(nullif(v_nimbu->>'nombre', ''), 'Nimbu'),
    greatest(1, coalesce((v_nimbu->>'nivel')::int, 1)),
    greatest(0, coalesce((v_nimbu->>'xp')::int, 0)),
    greatest(0, coalesce((v_nimbu->>'puntosHabilidad')::int, 0)),
    greatest(0, coalesce((v_nimbu->>'entrenamiento')::int, 0)),
    greatest(0, coalesce((v_nimbu->>'salud')::int, 0)),
    case when jsonb_typeof(v_nimbu->'habilidades') = 'array'
      then array(select jsonb_array_elements_text(v_nimbu->'habilidades'))
      else '{}'::text[] end,
    case when jsonb_typeof(v_nimbu->'habilidadesAprendidas') = 'array'
      then array(select jsonb_array_elements_text(v_nimbu->'habilidadesAprendidas'))
      else '{}'::text[] end,
    case when jsonb_typeof(v_nimbu->'habilidadesRechazadas') = 'array'
      then array(select jsonb_array_elements_text(v_nimbu->'habilidadesRechazadas'))
      else '{}'::text[] end,
    case when jsonb_typeof(v_nimbu->'evoluciones') = 'array' then v_nimbu->'evoluciones' else '[]'::jsonb end,
    case when jsonb_typeof(v_nimbu->'obediencia') = 'object' then v_nimbu->'obediencia' else '{}'::jsonb end,
    case when jsonb_typeof(v_nimbu->'ritmo') = 'object' then v_nimbu->'ritmo' else '{}'::jsonb end,
    case when jsonb_typeof(v_nimbu->'actividad') = 'object' then v_nimbu->'actividad' else '{}'::jsonb end,
    case when jsonb_typeof(v_memoria->'personalidad') = 'object' then v_memoria->'personalidad' else '{}'::jsonb end,
    now()
  )
  on conflict (jugador_id) do update set
    especie = excluded.especie,
    nombre = excluded.nombre,
    nivel = excluded.nivel,
    xp = excluded.xp,
    puntos_habilidad = excluded.puntos_habilidad,
    entrenamiento = excluded.entrenamiento,
    salud = excluded.salud,
    habilidades = excluded.habilidades,
    habilidades_aprendidas = excluded.habilidades_aprendidas,
    habilidades_rechazadas = excluded.habilidades_rechazadas,
    evoluciones = excluded.evoluciones,
    obediencia = excluded.obediencia,
    ritmo = excluded.ritmo,
    actividad = excluded.actividad,
    personalidad = excluded.personalidad,
    actualizado = now();

  -- 4.3 Memoria episódica (se reemplaza entera; tope 320)
  delete from public.nimbu_memoria where jugador_id = v_uid;
  insert into public.nimbu_memoria (jugador_id, orden, tipo, evento)
  select v_uid, (e.ord - 1)::int, coalesce(e.valor->>'tipo', 'evento'), e.valor
  from jsonb_array_elements(
    case when jsonb_typeof(v_memoria->'eventos') = 'array' then v_memoria->'eventos' else '[]'::jsonb end
  ) with ordinality as e(valor, ord)
  where jsonb_typeof(e.valor) = 'object' and e.ord <= 320;

  -- 4.4 Inventario
  delete from public.inventario where jugador_id = v_uid;
  insert into public.inventario (jugador_id, objeto_id, cantidad)
  select v_uid, e.key, (e.value #>> '{}')::int
  from jsonb_each(v_objetos) as e(key, value)
  where jsonb_typeof(e.value) = 'number' and (e.value #>> '{}')::numeric > 0;

  -- 4.5 Equipamiento (6 espacios del compañero)
  delete from public.equipamiento where jugador_id = v_uid;
  insert into public.equipamiento (jugador_id, criatura, espacio, objeto_id)
  select v_uid, 'nimbu', e.key, e.value #>> '{}'
  from jsonb_each(v_equipo) as e(key, value)
  where e.key = any (v_espacios)
    and jsonb_typeof(e.value) = 'string'
    and length(e.value #>> '{}') > 0;

  -- 4.6 Jefes derrotados
  delete from public.jefes_derrotados where jugador_id = v_uid;
  insert into public.jefes_derrotados (jugador_id, jefe_id, primera, victorias)
  select v_uid,
    e.key,
    case when (e.value->>'primera') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T'
      then (e.value->>'primera')::timestamptz else now() end,
    greatest(1, coalesce((e.value->>'victorias')::int, 1))
  from jsonb_each(v_jefes) as e(key, value)
  where jsonb_typeof(e.value) = 'object';

  -- 4.7 Encuentros del día (caché del mundo)
  delete from public.mundo_encuentros where jugador_id = v_uid;
  insert into public.mundo_encuentros (jugador_id, fecha, encuentro_id, datos)
  select v_uid,
    coalesce(v_fecha, current_date),
    coalesce(nullif(e.valor->>'id', ''), 'encuentro_' || e.ord::text),
    e.valor
  from jsonb_array_elements(
    case when jsonb_typeof(v_mundo->'encuentros') = 'array' then v_mundo->'encuentros' else '[]'::jsonb end
  ) with ordinality as e(valor, ord)
  where jsonb_typeof(e.valor) = 'object'
  on conflict (jugador_id, fecha, encuentro_id) do update set datos = excluded.datos;

  return jsonb_build_object(
    'ok', true,
    'jugador_id', v_uid,
    'actualizado', v_actualizado,
    'victorias', greatest(0, coalesce((v_contadores->>'combate_ganado')::int, 0))
  );
end;
$$;

comment on function public.guardar_partida(jsonb) is
  'Guarda la partida del usuario autenticado: snapshot en partidas.datos + proyecciones normalizadas, en una sola transacción.';

-- ----------------------------------------------------------------------------
-- 5. cargar_partida(): devuelve el snapshot de la partida del jugador
-- ----------------------------------------------------------------------------

create or replace function public.cargar_partida()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.datos
  from public.partidas p
  where p.id = auth.uid()
  limit 1;
$$;

comment on function public.cargar_partida() is
  'Devuelve la partida (esquema v3) del usuario autenticado, o null si aún no tiene ninguna guardada.';

-- ----------------------------------------------------------------------------
-- 6. registrar_evento(tipo, detalle): historial de eventos del jugador
-- ----------------------------------------------------------------------------

create or replace function public.registrar_evento(p_tipo text, p_detalle jsonb default '{}'::jsonb)
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_id bigint;
begin
  if v_uid is null then
    raise exception 'autenticacion_requerida' using errcode = '28000';
  end if;
  if not exists (select 1 from public.partidas p where p.id = v_uid) then
    raise exception 'partida_no_guardada' using errcode = 'P0001';
  end if;

  insert into public.historial_eventos (jugador_id, tipo, detalle)
  values (v_uid, coalesce(nullif(p_tipo, ''), 'evento'), coalesce(p_detalle, '{}'::jsonb))
  returning id into v_id;

  -- Se conservan los 200 eventos más recientes por jugador.
  delete from public.historial_eventos h
  where h.jugador_id = v_uid
    and h.id not in (
      select h2.id from public.historial_eventos h2
      where h2.jugador_id = v_uid
      order by h2.id desc
      limit 200
    );

  return v_id;
end;
$$;

comment on function public.registrar_evento(text, jsonb) is
  'Añade un evento al historial del jugador autenticado (máximo 200 recientes).';

-- ----------------------------------------------------------------------------
-- 7. Vista pública de jugadores (multijugador): solo columnas no sensibles
-- ----------------------------------------------------------------------------
-- No expone ubicación, correo ni el snapshot `datos`. Se lee con sesión
-- iniciada (authenticated). El propietario de la vista es postgres, por lo que
-- la vista puede leer todas las partidas y proyectar solo lo público.
-- ----------------------------------------------------------------------------

create or replace view public.ranking_jugadores
with (security_invoker = false) as
select
  p.id as jugador_id,
  p.jugador_nombre,
  n.nombre as nimbu_nombre,
  n.especie,
  n.nivel,
  n.xp,
  n.entrenamiento,
  p.victorias,
  p.derrotas,
  p.huidos,
  p.jefes_derrotados,
  coalesce((n.actividad->'total'->>'caminados')::numeric, 0)::int as metros_caminados,
  coalesce((n.actividad->'total'->>'corridos')::numeric, 0)::int as metros_corridos,
  coalesce((n.actividad->'total'->>'xp')::numeric, 0)::int as xp_entrenamiento,
  p.actualizado as visto
from public.partidas p
join public.nimbu_estado n on n.jugador_id = p.id;

comment on view public.ranking_jugadores is
  'Vista pública para multijugador: nombre, Nimbu, nivel y estadísticas agregadas de todos los jugadores (sin ubicación ni datos privados).';

revoke all on table public.ranking_jugadores from anon, public;
grant select on table public.ranking_jugadores to authenticated;

-- ----------------------------------------------------------------------------
-- 8. Permisos de ejecución de las funciones (solo usuarios con sesión)
-- ----------------------------------------------------------------------------

revoke all on function public.guardar_partida(jsonb) from public, anon;
revoke all on function public.cargar_partida() from public, anon;
revoke all on function public.registrar_evento(text, jsonb) from public, anon;
grant execute on function public.guardar_partida(jsonb) to authenticated;
grant execute on function public.cargar_partida() to authenticated;
grant execute on function public.registrar_evento(text, jsonb) to authenticated;

-- PostgREST debe recargar la caché de esquema para exponer las funciones y la vista.
notify pgrst, 'reload schema';
