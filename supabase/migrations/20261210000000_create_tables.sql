-- 여행비서 테이블 8개 (개발 설계서 3장)
-- Supabase 대시보드 > SQL Editor에 이 파일 내용을 그대로 붙여 넣고 Run을 누른다(decisions.md D-009).
-- 사용자가 삭제해도 행을 지우지 않고 deleted_at만 채운다. 날짜는 한국 날짜 date, 시각은 timestamptz.
-- 모든 테이블에 RLS를 켜고 정책을 두지 않아, 서버 API(service role)만 읽고 쓴다.

-- 기기
create table devices (
  device_id    uuid primary key,                       -- 첫 방문 때 화면이 만들어 localStorage에 둔다(F-01)
  platform     text not null check (platform in ('android', 'ios', 'other')),
  standalone   boolean not null default false,          -- 홈 화면 아이콘으로 열었는지(마지막 방문 기준)
  is_test      boolean not null default false,          -- 테스트 기기. 집계에서 뺀다(8장)
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

-- 여행. 상태(진행 중/지난 여행/삭제)는 저장하지 않고 계산한다.
create table trips (
  trip_id      uuid primary key default gen_random_uuid(),
  device_id    uuid not null references devices (device_id),
  title        text not null check (char_length(title) between 1 and 20),
  title_edited boolean not null default false,
  country      text not null check (country in ('일본', '중국', '베트남', '미국', '인도네시아')),
  bali         boolean not null default false check (not bali or country = '인도네시아'),
  depart_date  date not null,
  return_date  date not null,
  companion    text not null check (companion in ('혼자', '친구·연인', '아이 동반 가족', '부모님 동반 가족')),
  styles       text[] not null default '{}' check (styles <@ array['관광·맛집', '휴양', '쇼핑', '액티비티']::text[]),
  alert_on     boolean not null default true,
  alert_hour   smallint not null default 9 check (alert_hour between 0 and 23),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz,
  check (return_date >= depart_date and return_date - depart_date + 1 <= 90)
);
create index trips_device_idx on trips (device_id) where deleted_at is null;
create index trips_alert_idx on trips (alert_hour, depart_date) where deleted_at is null and alert_on;

-- 항목
create table items (
  item_id        uuid primary key default gen_random_uuid(),
  trip_id        uuid not null references trips (trip_id),
  source         text not null check (source in ('recommended', 'custom')),
  evidence_id    text,                                  -- 근거표 ID(COM-01 등). custom이면 비운다
  custom_name    text check (char_length(custom_name) between 1 and 30),
  days_before    smallint not null check (days_before >= 0),  -- 출발 기준 D-n
  rec_date       date not null,                         -- 권장 날짜
  deadline       date not null,                         -- 권장 기한(KPI용, 화면에 안 보임)
  past_at_assign boolean not null,                      -- 날짜를 정할 때 rec_date가 이미 지나 있었는지
  checked        boolean not null default false,
  checked_at     timestamptz,                           -- 마지막으로 체크한 시각
  created_at     timestamptz not null default now(),    -- custom 항목의 "추가한 순서"
  deleted_at     timestamptz,
  check (
    (source = 'recommended' and evidence_id is not null and custom_name is null)
    or (source = 'custom' and evidence_id is null and custom_name is not null)
  )
);
create index items_trip_idx on items (trip_id) where deleted_at is null;
create index items_rec_date_idx on items (rec_date) where deleted_at is null and not checked;

-- 체크 기록
create table check_logs (
  log_id           uuid primary key default gen_random_uuid(),
  item_id          uuid not null references items (item_id),
  trip_id          uuid not null references trips (trip_id),
  device_id        uuid not null references devices (device_id),
  action           text not null check (action in ('check', 'uncheck')),
  at               timestamptz not null default now(),
  deadline_at_time date not null,                       -- 그 시각의 권장 기한
  screen           text not null check (screen in ('home', 'list', 'detail'))
);
create index check_logs_item_idx on check_logs (item_id, at);

-- 알림 구독. 기기마다 active는 1개만 둔다.
create table push_subscriptions (
  subscription_id uuid primary key default gen_random_uuid(),
  device_id       uuid not null references devices (device_id),
  fcm_token       text not null unique,
  status          text not null default 'active' check (status in ('active', 'revoked')),
  created_at      timestamptz not null default now(),
  revoked_at      timestamptz,
  revoked_reason  text check (revoked_reason in ('unregistered', 'permission', 'replaced'))
);
create unique index push_subscriptions_one_active on push_subscriptions (device_id) where status = 'active';

-- 알림 발송
create table push_logs (
  push_id   uuid primary key default gen_random_uuid(),
  device_id uuid not null references devices (device_id),
  sent_at   timestamptz not null default now(),
  combined  boolean not null,                           -- 묶음 여부
  result    text not null check (result in ('success', 'fail')),
  error     text,
  items     jsonb not null                              -- [{trip_id, item_id, kind: today | past}]
);
create index push_logs_device_idx on push_logs (device_id, sent_at);

-- 알림 설정 기록
create table alert_setting_logs (
  log_id     uuid primary key default gen_random_uuid(),
  trip_id    uuid not null references trips (trip_id),
  device_id  uuid not null references devices (device_id),
  alert_on   boolean not null,
  alert_hour smallint not null check (alert_hour between 0 and 23),
  at         timestamptz not null default now()
);

-- 여행 변경 기록. 항목 추가·삭제는 items의 created_at·deleted_at으로 본다.
create table trip_events (
  event_id        uuid primary key default gen_random_uuid(),
  trip_id         uuid not null references trips (trip_id),
  device_id       uuid not null references devices (device_id),
  type            text not null check (type in ('create', 'update', 'delete')),
  changed_fields  text[] not null default '{}',
  date_shift_days integer not null default 0,
  items_added     integer not null default 0,
  items_removed   integer not null default 0,
  at              timestamptz not null default now()
);
create index trip_events_trip_idx on trip_events (trip_id, at);

-- RLS: 켜고 정책을 두지 않는다(서버 API의 service role만 접근)
alter table devices            enable row level security;
alter table trips              enable row level security;
alter table items              enable row level security;
alter table check_logs         enable row level security;
alter table push_subscriptions enable row level security;
alter table push_logs          enable row level security;
alter table alert_setting_logs enable row level security;
alter table trip_events        enable row level security;
