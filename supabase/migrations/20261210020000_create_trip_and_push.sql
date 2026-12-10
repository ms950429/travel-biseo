-- 여행 만들기와 알림 구독 함수 (개발 설계서 5장 "저장", 7장)
-- Supabase 대시보드 > SQL Editor에 붙여 넣고 Run(decisions.md D-009).
-- 서버 API(service role)만 부른다. anon·authenticated는 부를 수 없게 막는다.

-- 여행 저장 + 항목 저장 + 기록을 한 번에. 중간에 실패하면 아무것도 바뀌지 않는다.
-- 항목 목록과 날짜는 서버(lib/trip.ts)가 계산해서 넘긴다.
-- 진행 중인 여행(삭제 안 함 + 출발일 ≥ 오늘)이 이미 2개면 'trip_limit' 오류를 낸다.
create or replace function create_trip(
  p_device_id uuid,
  p_trip jsonb,    -- {title, country, bali, depart_date, return_date, companion, styles[]}
  p_items jsonb,   -- [{evidence_id, days_before, rec_date, deadline, past_at_assign}]
  p_today date
) returns uuid
language plpgsql
set search_path = public
as $$
declare
  v_trip_id uuid;
  v_live int;
begin
  -- 기기 등록이 아직 안 된 경우를 대비해 넣어 둔다(열 때마다 /api/devices가 platform을 고친다)
  insert into devices (device_id, platform) values (p_device_id, 'other') on conflict (device_id) do nothing;

  -- 같은 기기에서 동시에 두 번 만들 때 개수 검사가 겹치지 않게 기기 행을 잠근다
  perform 1 from devices where device_id = p_device_id for update;

  select count(*) into v_live from trips
  where device_id = p_device_id and deleted_at is null and depart_date >= p_today;
  if v_live >= 2 then
    raise exception 'trip_limit';
  end if;

  insert into trips (device_id, title, country, bali, depart_date, return_date, companion, styles)
  values (
    p_device_id,
    p_trip->>'title',
    p_trip->>'country',
    (p_trip->>'bali')::boolean,
    (p_trip->>'depart_date')::date,
    (p_trip->>'return_date')::date,
    p_trip->>'companion',
    array(select jsonb_array_elements_text(p_trip->'styles'))
  )
  returning trip_id into v_trip_id;

  insert into items (trip_id, source, evidence_id, days_before, rec_date, deadline, past_at_assign)
  select v_trip_id, 'recommended', x->>'evidence_id', (x->>'days_before')::smallint,
         (x->>'rec_date')::date, (x->>'deadline')::date, (x->>'past_at_assign')::boolean
  from jsonb_array_elements(p_items) as x;

  insert into trip_events (trip_id, device_id, type, items_added)
  values (v_trip_id, p_device_id, 'create', jsonb_array_length(p_items));

  return v_trip_id;
end;
$$;

-- 알림 구독 저장. 기기마다 active는 1개만 둔다.
-- 같은 토큰이 이 기기에 active로 있으면 그대로 두고, 없으면 이 기기의 다른 active를 replaced로 바꾼 뒤 새로 만든다.
create or replace function subscribe_push(p_device_id uuid, p_token text) returns void
language plpgsql
set search_path = public
as $$
begin
  insert into devices (device_id, platform) values (p_device_id, 'other') on conflict (device_id) do nothing;

  if exists (select 1 from push_subscriptions
             where fcm_token = p_token and device_id = p_device_id and status = 'active') then
    return;
  end if;

  update push_subscriptions
     set status = 'revoked', revoked_at = now(), revoked_reason = 'replaced'
   where device_id = p_device_id and status = 'active';

  -- 같은 토큰이 다른 기기나 해제된 상태로 남아 있으면 이 기기의 active로 다시 쓴다(fcm_token은 하나만 둔다)
  insert into push_subscriptions (device_id, fcm_token)
  values (p_device_id, p_token)
  on conflict (fcm_token) do update
     set device_id = excluded.device_id, status = 'active', created_at = now(),
         revoked_at = null, revoked_reason = null;
end;
$$;

revoke execute on function create_trip(uuid, jsonb, jsonb, date) from public, anon, authenticated;
revoke execute on function subscribe_push(uuid, text) from public, anon, authenticated;
grant execute on function create_trip(uuid, jsonb, jsonb, date) to service_role;
grant execute on function subscribe_push(uuid, text) to service_role;
