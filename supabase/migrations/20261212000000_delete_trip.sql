-- 여행 삭제 (F-11, 개발 설계서 6장 DELETE /api/trips/:id)
-- 행을 지우지 않고 trips.deleted_at만 채우고, 같은 트랜잭션에서 trip_events에 'delete'를 남긴다.
-- 항목은 그대로 둔다(여행이 삭제되면 어느 화면·알림에서도 보이지 않는다).
-- 진행 중인 여행과 지난 여행 모두 지울 수 있다. 반환: 삭제한 여행의 출발일(trip_status 계산용).

create or replace function delete_trip(p_device_id uuid, p_trip_id uuid)
returns date
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_depart date;
begin
  update trips set deleted_at = now()
   where trip_id = p_trip_id and device_id = p_device_id and deleted_at is null
  returning depart_date into v_depart;
  if v_depart is null then raise exception 'not_found'; end if;

  insert into trip_events (trip_id, device_id, type) values (p_trip_id, p_device_id, 'delete');
  return v_depart;
end;
$$;

revoke execute on function delete_trip(uuid, uuid) from public, anon, authenticated;
grant execute on function delete_trip(uuid, uuid) to service_role;
