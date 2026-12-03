-- MOYEO — 팀원들의 안 되는 날을 모아 다 같이 모일 수 있는 날 찾기 (Cloudflare D1)
-- 팀(이름 + 6자리 PIN)마다 따로. PIN 으로 들어온 기기는 sessions 토큰으로 기억한다.
-- 재실행해도 안전하도록 IF NOT EXISTS 만 쓴다(DROP 없음 → 기존 기록 보존).

CREATE TABLE IF NOT EXISTS teams (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  pin        TEXT NOT NULL UNIQUE,         -- 6자리 숫자, 팀 초대 코드
  created_at TEXT NOT NULL,
  view_from  TEXT,                         -- 방장이 정한 기간 범위 'YYYY-MM' (없으면 오늘부터 N주)
  view_to    TEXT,
  count_weekend INTEGER NOT NULL DEFAULT 0 -- 모일 수 있는 날 기준(방장이 정함): 0 평일 · 1 평일+주말 · 2 주말(공휴일은 주말로)
);

-- 기기(브라우저) 접속. 팀 PIN 으로 들어오면 member_id 없이 생기고, 내 ID 로 로그인하면 member_id 가 채워진다.
-- '로그아웃'은 member_id 를 비우고, '이 기기에서 팀 나가기'는 행을 지운다.
CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  team_id    TEXT NOT NULL,
  created_at TEXT NOT NULL,
  member_id  TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_team ON sessions(team_id);

-- 팀원. id 는 내부 불변 키(기록이 따라감), name 은 팀에 보이는 닉네임.
-- code_hash = SHA-256(team_id + ':' + 내 ID) — 팀 안에서 각자의 개인 PIN 처럼 쓰는 ID 는 원문을 저장하지 않는다.
-- is_owner = 호스트(예전 이름 '방장', 팀에 1명). 호스트가 없는 팀은 처음 등록한 사람이 호스트가 된다.
-- is_staff = 스태프(여러 명): 팀 설정·모든 모임·장소 관리는 호스트와 같고, 스태프 지정·해제·호스트 넘기기·팀원 빼기는 호스트만.
CREATE TABLE IF NOT EXISTS members (
  id         TEXT PRIMARY KEY,
  team_id    TEXT NOT NULL,
  name       TEXT NOT NULL,
  created_at TEXT NOT NULL,
  code_hash  TEXT,
  is_owner   INTEGER NOT NULL DEFAULT 0,
  is_staff   INTEGER NOT NULL DEFAULT 0,
  UNIQUE (team_id, name)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_members_code ON members(team_id, code_hash);

-- 안 되는 날. 한 사람·한 날짜에 한 행(하루 단위).
--   kind: vac(휴가) | trip(출장·외근) | edu(교육) | personal(개인) | etc(기타)
--   slot: all(종일) | lunch(점심만 안 됨) | dinner(저녁만 안 됨) — 반차·반반차·외근은 모임에 빠지는 쪽만
CREATE TABLE IF NOT EXISTS offdays (
  team_id    TEXT NOT NULL,
  member_id  TEXT NOT NULL,
  date       TEXT NOT NULL,                -- 'YYYY-MM-DD'
  kind       TEXT NOT NULL DEFAULT 'vac',
  note       TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  slot       TEXT NOT NULL DEFAULT 'all',
  PRIMARY KEY (member_id, date)
);
CREATE INDEX IF NOT EXISTS idx_offdays_team_date ON offdays(team_id, date);

-- 모임: 달('YYYY-MM')마다 여러 개. 팀원 누구나 만들고, 만든 사람·방장이 이름 바꾸기·지우기·확정.
-- 확정하면 conf_date(날짜)·conf_time(lunch|dinner)·conf_place(장소 id, 없을 수 있음)가 채워지고 투표는 닫힘.
CREATE TABLE IF NOT EXISTS meetings (
  id         TEXT PRIMARY KEY,
  team_id    TEXT NOT NULL,
  ym         TEXT NOT NULL,
  title      TEXT NOT NULL,
  created_by TEXT,
  created_at TEXT NOT NULL,
  conf_date  TEXT,
  conf_time  TEXT,
  conf_place TEXT,
  conf_by    TEXT,
  conf_at    TEXT,
  weeks      TEXT NOT NULL DEFAULT ''  -- 날짜 투표 범위: 그 달의 몇째 주('2,3', 일요일 시작 달력 줄). '' = 그 달 전체
);
CREATE INDEX IF NOT EXISTS idx_meetings_team_ym ON meetings(team_id, ym);

-- 장소 후보(모임마다 따로, 팀원 누구나 올림, 올린 사람·방장만 지움)
CREATE TABLE IF NOT EXISTS places (
  id         TEXT PRIMARY KEY,
  team_id    TEXT NOT NULL,
  name       TEXT NOT NULL,
  memo       TEXT NOT NULL DEFAULT '',
  created_by TEXT,
  created_at TEXT NOT NULL,
  meeting_id TEXT,
  url        TEXT NOT NULL DEFAULT ''     -- 링크(지도·가게 페이지 등, http/https 만). '' = 없음
);
CREATE INDEX IF NOT EXISTS idx_places_team ON places(team_id);
CREATE INDEX IF NOT EXISTS idx_places_meeting ON places(meeting_id);

-- 투표(모임별, 여러 개 고르기). kind: date(choice='YYYY-MM-DD') | time(lunch|dinner) | place(choice=places.id)
CREATE TABLE IF NOT EXISTS votes (
  meeting_id TEXT NOT NULL,
  team_id    TEXT NOT NULL,
  member_id  TEXT NOT NULL,
  kind       TEXT NOT NULL,
  choice     TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (meeting_id, member_id, kind, choice)
);
CREATE INDEX IF NOT EXISTS idx_votes_team ON votes(team_id);
CREATE INDEX IF NOT EXISTS idx_votes_meeting ON votes(meeting_id);

-- 앱 알림(웹 푸시) 구독: 기기 구독 endpoint 를 그 기기 세션 토큰에 묶음(로그아웃·나가기면 지움). 받는 사람 = 세션의 팀원
CREATE TABLE IF NOT EXISTS push_subs (
  endpoint   TEXT NOT NULL,
  token      TEXT NOT NULL,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (endpoint, token)
);
CREATE INDEX IF NOT EXISTS idx_push_token ON push_subs(token);

-- PIN 마구 넣기·팀 마구 만들기 막기(IP 별 횟수)
CREATE TABLE IF NOT EXISTS limits (
  ip   TEXT NOT NULL,
  kind TEXT NOT NULL,                      -- join_fail | create
  at   INTEGER NOT NULL                    -- epoch ms
);
CREATE INDEX IF NOT EXISTS idx_limits ON limits(ip, kind, at);
