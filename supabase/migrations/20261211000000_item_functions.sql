-- 항목 체크·추가·삭제 (기능명세서 F-06, F-08 / 개발 설계서 3·5·6장)
-- 각 함수는 요청한 기기의 여행·항목인지 확인하고, 한 번에 저장한다.
--   없거나 다른 기기 것이면 'not_found' 오류 → API 404
--   지난 여행(오늘 > 출발일)이면 'ended' 오류 → API 403
-- p_today는 서버가 계산한 한국 날짜(lib/dates.ts todayKst)다.

-- 체크·체크 해제 + 체크 기록(check_logs, 그 시각의 권장 기한 포함)
-- 이미 같은 상태면 아무것도 바꾸지 않고 기록도 남기지 않는다(두 번 눌림 등).
create or replace function set_item_checked(
  p_device_id uuid,
  p_item_id   uuid,
  p_checked   boolean,
  p_screen    text,
  p_today     date
) returns jsonb
language plpgsql
as $$
declare
  v_item  items%rowtype;
  v_trip  trips%rowtype;
  v_changed boolean := false;
begin
  select * into v_item from items where item_id = p_item_id and deleted_at is null for update;
  if not found then raise exception 'not_found'; end if;

  select * into v_trip from trips where trip_id = v_item.trip_id and deleted_at is null;
  if not found or v_trip.device_id <> p_device_id then raise exception 'not_found'; end if;
  if p_today > v_trip.depart_date then raise exception 'ended'; end if;

  if v_item.checked <> p_checked then
    update items
       set checked = p_checked,
           checked_at = case when p_checked then now() else checked_at end
     where item_id = p_item_id;

    insert into check_logs (item_id, trip_id, device_id, action, deadline_at_time, screen)
    values (p_item_id, v_item.trip_id, p_device_id, case when p_checked then 'check' else 'uncheck' end,
            v_item.deadline, p_screen);
    v_changed := true;
  end if;

  return jsonb_build_object(
    'trip_id', v_item.trip_id,
    'source', v_item.source,
    'days_before', v_item.days_before,
    'rec_date', v_item.rec_date,
    'deadline', v_item.deadline,
    'changed', v_changed
  );
end;
$$;

-- 직접 추가 항목 넣기. 날짜 계산(days_before, rec_date, deadline)과 입력 검사는 API가 한다.
create or replace function add_custom_item(
  p_device_id   uuid,
  p_trip_id     uuid,
  p_name        text,
  p_days_before smallint,
  p_rec_date    date,
  p_deadline    date,
  p_today       date
) returns uuid
language plpgsql
as $$
declare
  v_trip trips%rowtype;
  v_item_id uuid;
begin
  select * into v_trip from trips where trip_id = p_trip_id and deleted_at is null;
  if not found or v_trip.device_id <> p_device_id then raise exception 'not_found'; end if;
  if p_today > v_trip.depart_date then raise exception 'ended'; end if;

  insert into items (trip_id, source, evidence_id, custom_name, days_before, rec_date, deadline, past_at_assign)
  values (p_trip_id, 'custom', null, p_name, p_days_before, p_rec_date, p_deadline, p_rec_date < p_today)
  returning item_id into v_item_id;

  return v_item_id;
end;
$$;

-- 여러 항목 삭제(deleted_at만 채운다, 4장 9번). 하나라도 조건에 맞지 않으면 아무것도 지우지 않는다.
-- 지운 항목의 trip_id·source를 돌려준다(GA4 item_delete).
create or replace function delete_items(
  p_device_id uuid,
  p_item_ids  uuid[],
  p_today     date
) returns jsonb
language plpgsql
as $$
declare
  v_found int;
  v_ended int;
  v_result jsonb;
begin
  select count(*), count(*) filter (where p_today > t.depart_date)
    into v_found, v_ended
    from items i
    join trips t on t.trip_id = i.trip_id
   where i.item_id = any(p_item_ids)
     and i.deleted_at is null
     and t.deleted_at is null
     and t.device_id = p_device_id;

  if v_found <> (select count(distinct x) from unnest(p_item_ids) x) then raise exception 'not_found'; end if;
  if v_ended > 0 then raise exception 'ended'; end if;

  with d as (
    update items set deleted_at = now()
     where item_id = any(p_item_ids)
    returning item_id, trip_id, source
  )
  select coalesce(jsonb_agg(jsonb_build_object('item_id', item_id, 'trip_id', trip_id, 'source', source)), '[]'::jsonb)
    into v_result from d;

  return v_result;
end;
$$;

revoke execute on function set_item_checked(uuid, uuid, boolean, text, date) from public, anon, authenticated;
revoke execute on function add_custom_item(uuid, uuid, text, smallint, date, date, date) from public, anon, authenticated;
revoke execute on function delete_items(uuid, uuid[], date) from public, anon, authenticated;
grant execute on function set_item_checked(uuid, uuid, boolean, text, date) to service_role;
grant execute on function add_custom_item(uuid, uuid, text, smallint, date, date, date) to service_role;
grant execute on function delete_items(uuid, uuid[], date) to service_role;
