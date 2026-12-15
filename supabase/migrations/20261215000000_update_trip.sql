-- 여행 정보 수정 (기능명세서 F-09, 4장 8번 / 개발 설계서 5장 "저장", 6장 PATCH /api/trips/:id)
-- 다시 계산은 서버(lib/trip-edit.ts)가 하고, 이 함수는 그 결과를 한 번에 저장한다. 중간에 실패하면 아무것도 바뀌지 않는다.
--   없거나 다른 기기 것이면 'not_found' → API 404, 지난 여행이면 'ended' → API 403

-- 조건이 바뀌어 빠진 항목 표시. 사용자가 삭제한 항목(false)은 다시 들어오지 않고, 조건 때문에 빠진 항목(true)은 조건이 다시 맞으면 새로 들어온다.
alter table items add column if not exists removed_by_condition boolean not null default false;

create or replace function update_trip(
  p_device_id uuid,
  p_trip_id   uuid,
  p_trip      jsonb,  -- {title, title_edited, depart_date, return_date, companion, styles[], bali}
  p_moves     jsonb,  -- [{item_id, rec_date, deadline, past_at_assign}]
  p_remove    uuid[],
  p_add       jsonb,  -- [{evidence_id, days_before, rec_date, deadline, past_at_assign}]
  p_event     jsonb,  -- {changed_fields[], date_shift_days}
  p_today     date
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  v_trip    trips%rowtype;
  v_removed int;
begin
  select * into v_trip from trips
   where trip_id = p_trip_id and device_id = p_device_id and deleted_at is null
   for update;
  if not found then raise exception 'not_found'; end if;
  if p_today > v_trip.depart_date then raise exception 'ended'; end if;

  update trips set
    title        = p_trip->>'title',
    title_edited = (p_trip->>'title_edited')::boolean,
    depart_date  = (p_trip->>'depart_date')::date,
    return_date  = (p_trip->>'return_date')::date,
    companion    = p_trip->>'companion',
    styles       = array(select jsonb_array_elements_text(p_trip->'styles')),
    bali         = (p_trip->>'bali')::boolean,
    updated_at   = now()
  where trip_id = p_trip_id;

  update items i set
    rec_date       = (m->>'rec_date')::date,
    deadline       = (m->>'deadline')::date,
    past_at_assign = (m->>'past_at_assign')::boolean
  from jsonb_array_elements(p_moves) as m
  where i.item_id = (m->>'item_id')::uuid and i.trip_id = p_trip_id and i.deleted_at is null;

  update items set deleted_at = now(), removed_by_condition = true
   where item_id = any(p_remove) and trip_id = p_trip_id
     and deleted_at is null and source = 'recommended' and not checked;
  get diagnostics v_removed = row_count;

  insert into items (trip_id, source, evidence_id, days_before, rec_date, deadline, past_at_assign)
  select p_trip_id, 'recommended', x->>'evidence_id', (x->>'days_before')::smallint,
         (x->>'rec_date')::date, (x->>'deadline')::date, (x->>'past_at_assign')::boolean
  from jsonb_array_elements(p_add) as x;

  insert into trip_events (trip_id, device_id, type, changed_fields, date_shift_days, items_added, items_removed)
  values (
    p_trip_id, p_device_id, 'update',
    array(select jsonb_array_elements_text(p_event->'changed_fields')),
    (p_event->>'date_shift_days')::int,
    jsonb_array_length(p_add),
    v_removed
  );

  return jsonb_build_object('items_added', jsonb_array_length(p_add), 'items_removed', v_removed);
end;
$$;

revoke execute on function update_trip(uuid, uuid, jsonb, jsonb, uuid[], jsonb, jsonb, date) from public, anon, authenticated;
grant execute on function update_trip(uuid, uuid, jsonb, jsonb, uuid[], jsonb, jsonb, date) to service_role;
