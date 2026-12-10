-- 여행 알림 설정 저장 (기능명세서 F-07 / 개발 설계서 6장 PATCH /api/trips/:id/alert)
-- trips.alert_on·alert_hour를 바꾸고, 같은 트랜잭션에서 alert_setting_logs에 남긴다.
--   없거나 다른 기기 것이면 'not_found' → API 404, 지난 여행이면 'ended' → API 403
-- p_today는 서버가 계산한 한국 날짜다.

create or replace function set_trip_alert(
  p_device_id uuid,
  p_trip_id   uuid,
  p_on        boolean,
  p_hour      smallint,
  p_today     date
) returns void
language plpgsql
as $$
declare
  v_trip trips%rowtype;
begin
  select * into v_trip from trips
   where trip_id = p_trip_id and device_id = p_device_id and deleted_at is null
   for update;
  if not found then raise exception 'not_found'; end if;
  if p_today > v_trip.depart_date then raise exception 'ended'; end if;

  if v_trip.alert_on is distinct from p_on or v_trip.alert_hour is distinct from p_hour then
    update trips set alert_on = p_on, alert_hour = p_hour where trip_id = p_trip_id;
    insert into alert_setting_logs (trip_id, device_id, alert_on, alert_hour) values (p_trip_id, p_device_id, p_on, p_hour);
  end if;
end;
$$;

revoke execute on function set_trip_alert(uuid, uuid, boolean, smallint, date) from public, anon, authenticated;
grant execute on function set_trip_alert(uuid, uuid, boolean, smallint, date) to service_role;
