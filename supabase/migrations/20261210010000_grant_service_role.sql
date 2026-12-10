-- 서버 API(service role)에 테이블 권한 주기
-- 새 Supabase 프로젝트는 public 스키마에 만든 테이블에 권한을 자동으로 주지 않는다.
-- 화면은 DB에 직접 붙지 않으므로(개발 설계서 1장) anon·authenticated에는 주지 않고 service_role에만 준다.
-- Supabase 대시보드 > SQL Editor에 붙여 넣고 Run(decisions.md D-009).

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;

-- 앞으로 만들 테이블·함수도 service_role이 바로 쓸 수 있게
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant execute on functions to service_role;
