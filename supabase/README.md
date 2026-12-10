# LightNow 서버 (Supabase) 연결하기

1. https://supabase.com 에서 새 프로젝트를 만든다 (Region: Northeast Asia (Seoul)).
2. 왼쪽 SQL Editor > New query에 `supabase/schema.sql`을 통째로 붙여넣고 Run.
   지금 앱에 있던 추천 공고 11개와 국민대·포스텍 학사일정이 같이 들어간다.
3. Authentication > Users > Add user로 운영자 계정(이메일+비밀번호)을 만든다.
4. SQL Editor에서 운영자 등록:
   `insert into public.admins (user_id) select id from auth.users where email = '운영자 이메일';`
5. Project Settings > API에서 Project URL과 anon public key를 복사해서
   프로젝트 폴더에 `.env` 파일을 만든다 (`.env.example` 참고).
6. `npx expo start`를 다시 켜고, 웹에서 `/admin`으로 들어가 로그인.

- 앱은 발행(published) 상태 공고만 받아간다. 서버에 연결이 안 되면 마지막으로 받은 값, 그것도 없으면 코드 안 기본값을 쓴다.
- anon key는 앱에 들어가도 되는 공개 키다. service_role key는 절대 .env나 앱에 넣지 말 것.
