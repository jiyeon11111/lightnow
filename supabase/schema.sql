-- LightNow 콘텐츠 서버 (Supabase)
-- Supabase 대시보드 > SQL Editor에 통째로 붙여넣고 Run 한 번이면 된다.
-- 앱은 published 상태만 읽고, 쓰기는 admins 테이블에 등록된 운영자만 할 수 있다.

-- 운영자 목록 ------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

drop policy if exists "admins read self" on public.admins;
create policy "admins read self" on public.admins for select using (user_id = auth.uid());

-- 추천 공고 (LightNow Picks) ------------------------------------------------
create table if not exists public.picks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  host text not null default '',
  category text not null,
  link text not null unique,
  deadline date not null,
  fields text[] not null default '{}',
  senior_only boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  memo text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.picks enable row level security;

drop policy if exists "picks public read" on public.picks;
create policy "picks public read" on public.picks for select using (status = 'published' or public.is_admin());
drop policy if exists "picks admin write" on public.picks;
create policy "picks admin write" on public.picks for all using (public.is_admin()) with check (public.is_admin());

-- 학교 학사일정 프리셋 -------------------------------------------------------
create table if not exists public.school_presets (
  id text primary key,
  name text not null unique,
  source text not null default '',
  checked_at date,
  items jsonb not null default '[]',  -- [{title, category, deadline}]
  published boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.school_presets enable row level security;

drop policy if exists "schools public read" on public.school_presets;
create policy "schools public read" on public.school_presets for select using (published or public.is_admin());
drop policy if exists "schools admin write" on public.school_presets;
create policy "schools admin write" on public.school_presets for all using (public.is_admin()) with check (public.is_admin());

-- 앱 설정 (이번 주 Picks 라벨 등) ---------------------------------------------
create table if not exists public.app_config (
  key text primary key,
  value text not null
);
alter table public.app_config enable row level security;

drop policy if exists "config public read" on public.app_config;
create policy "config public read" on public.app_config for select using (true);
drop policy if exists "config admin write" on public.app_config;
create policy "config admin write" on public.app_config for all using (public.is_admin()) with check (public.is_admin());

-- updated_at 자동 갱신 ------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists picks_touch on public.picks;
create trigger picks_touch before update on public.picks for each row execute function public.touch_updated_at();
drop trigger if exists schools_touch on public.school_presets;
create trigger schools_touch before update on public.school_presets for each row execute function public.touch_updated_at();

-- 지금 앱에 들어 있는 데이터 옮기기 (2026-12-10 기준) ---------------------------
insert into public.app_config (key, value) values ('picks_week', 'DEC W2')
on conflict (key) do nothing;

insert into public.picks (title, host, category, link, deadline, fields, senior_only, status) values
  ('2027 에몬스 장학생 19기', '에몬스가구', '장학금', 'https://linkareer.com/activity/366054', '2027-01-08', '{}', false, 'published'),
  ('2027학년도 운해장학재단 장학생', '운해장학재단', '장학금', 'https://community.linkareer.com/honeytips/2471127', '2026-12-18', '{반도체,개발/IT,데이터/AI}', false, 'published'),
  ('2027년 상반기 체험형 인턴', '헨켈코리아', '인턴', 'https://linkareer.com/activity/369467', '2026-12-22', '{기획/전략,마케팅/광고,금융/경제}', true, 'published'),
  ('데이터 사업 PM 인턴', '플리토', '인턴', 'https://linkareer.com/activity/369243', '2026-12-13', '{데이터/AI,기획/전략}', false, 'published'),
  ('2027년 신입사원 공개채용 (채용연계형 인턴)', '하나손해보험', '인턴', 'https://linkareer.com/activity/367821', '2026-12-13', '{금융/경제,데이터/AI,개발/IT}', true, 'published'),
  ('유니즈 크리에이터 1기', '에브리유니즈', '대외활동', 'https://linkareer.com/activity/369521', '2026-12-20', '{콘텐츠/미디어,마케팅/광고,디자인}', false, 'published'),
  ('제38기 대법원 대학생 기자단', '대법원', '대외활동', 'https://linkareer.com/activity/366670', '2026-12-15', '{콘텐츠/미디어}', false, 'published'),
  ('UGC 크리에이터 1기', 'UGC Ninja', '대외활동', 'https://linkareer.com/activity/367065', '2026-12-26', '{콘텐츠/미디어,마케팅/광고}', false, 'published'),
  ('지역밀착형 사회문제 해결지원 프로젝트', '더컴퍼니씨 · 대구', '공모전', 'https://linkareer.com/activity/366955', '2026-12-27', '{사회공헌,기획/전략}', false, 'published'),
  ('대학생 프로젝트 봉사단 WE DO', 'WE DO · 서울', '대외활동', 'https://linkareer.com/activity/327613', '2026-12-31', '{사회공헌,교육}', false, 'published'),
  ('교육봉사단체 우리누리 19기 멘토', '세종 우리누리 · 세종', '대외활동', 'https://linkareer.com/activity/350100', '2027-01-01', '{교육,사회공헌}', false, 'published')
on conflict (link) do nothing;

insert into public.school_presets (id, name, source, checked_at, items) values
  ('kookmin', '국민대학교', 'kookmin.ac.kr 학사일정', '2026-12-08', '[
    {"title":"2학기 기말시험 끝","category":"시험","deadline":"2026-12-14"},
    {"title":"동계방학 시작","category":"학사일정","deadline":"2026-12-22"},
    {"title":"2학기 성적 이의신청·정정 마감","category":"학사일정","deadline":"2026-12-28"},
    {"title":"동계 계절학기 수업 끝","category":"학사일정","deadline":"2027-01-13"},
    {"title":"2027-1학기 휴학·복학 신청 마감","category":"학사일정","deadline":"2027-01-22"},
    {"title":"2027-1학기 수강신청 시작","category":"수강신청","deadline":"2027-02-11"},
    {"title":"2027-1학기 등록 마감","category":"학사일정","deadline":"2027-02-26"}
  ]'),
  ('postech', '포항공과대학교 (POSTECH)', 'postech.ac.kr 학사안내', '2026-12-08', '[
    {"title":"2학기 기말고사 시작","category":"시험","deadline":"2026-12-21"},
    {"title":"2학기 기말고사 끝","category":"시험","deadline":"2026-12-24"}
  ]')
on conflict (id) do nothing;

-- 운영자 등록: Authentication > Users에서 운영자 계정을 만든 뒤 아래 이메일을 바꿔서 실행
-- insert into public.admins (user_id) select id from auth.users where email = '운영자@이메일';
