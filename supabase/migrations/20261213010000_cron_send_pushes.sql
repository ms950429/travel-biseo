-- 매시 알림 발송 예약 (개발 설계서 7장, 11장 10번)
-- Supabase Cron(pg_cron)이 매시 0분에 Vercel의 /api/cron/send-pushes를 부른다(pg_net).
-- 호출 헤더의 CRON_SECRET은 Supabase Vault에 두고, 같은 값을 Vercel 환경 변수 CRON_SECRET에 넣는다.
-- 이 파일에는 비밀값이 없다. Vault의 값은 처음 실행할 때 무작위로 만든다.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- CRON_SECRET: 없을 때만 만든다(다시 실행해도 값이 바뀌지 않는다). 64자 무작위 16진수.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'cron_secret') then
    perform vault.create_secret(
      replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
      'cron_secret',
      'send-pushes 호출 헤더. Vercel 환경 변수 CRON_SECRET과 같은 값'
    );
  end if;
end;
$$;

-- 매시 0분(UTC 기준이지만 한국과 분 단위가 같다). 같은 이름으로 다시 실행하면 바꿔 쓴다.
select cron.schedule(
  'send-pushes',
  '0 * * * *',
  $job$
  select net.http_post(
    url := 'https://travel-biseo-two.vercel.app/api/cron/send-pushes',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $job$
);
