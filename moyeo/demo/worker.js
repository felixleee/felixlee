// MOYEO — Cloudflare Workers + D1
// 팀원들이 각자 '안 되는 날'을 하루 단위로 적으면, 다 같이 모일 수 있는 날을 찾아 준다.
// 들어오는 순서: 팀 PIN(6자리) → 내 ID(팀 안에서 각자의 개인 PIN 같은 것). 처음이면 ID + 이름(닉네임)으로 등록.
// 기기는 sessions 토큰(X-Token)으로 기억하고, 로그인하면 그 토큰에 팀원(member_id)이 붙는다.
// 안 되는 날·이름·ID 는 본인만 고친다. 팀 이름 바꾸기·팀 설정·팀원 빼기는 호스트만, 모든 모임·장소 관리는 호스트·스태프.
// 화면·아이콘은 [assets], /api/* 만 이 워커가 처리.

const KINDS = ['vac', 'trip', 'edu', 'personal', 'etc'];
const TIMES = ['lunch', 'dinner']; // 시간대 투표: 점심·저녁
const SLOTS = ['all', 'lunch', 'dinner']; // 안 되는 날의 시간대: 종일·점심만·저녁만
const MAX_PLACE = 30;
const MAX_PLACES = 30;       // 모임 하나의 장소 후보 수
const MAX_MEET_TITLE = 20;
const MAX_MEETINGS = 10;     // 한 달에 만들 수 있는 모임 수
const MAX_MEMBERS = 50;
const MAX_NAME = 20;
const MAX_TEAM = 30;
const MAX_NOTE = 60;
const MIN_CODE = 4;
const MAX_CODE = 20;
const MAX_DATES = 92;        // 한 번에 넣거나 지울 수 있는 날짜 수(약 석 달)
const MAX_SPAN_DAYS = 800;   // 한 번에 읽을 수 있는 기간
const FAIL_LIMIT = 10;       // IP 하나가 10분에 틀릴 수 있는 횟수(팀 PIN·내 ID 각각)
const CREATE_LIMIT = 10;     // IP 하나가 1시간에 만들 수 있는 팀 수

import { sendPush } from './webpush.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env.DB, url, env, ctx);
      } catch (e) {
        if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.code);
        return json({ error: e.message || '알 수 없는 오류' }, 400);
      }
    }
    return env.ASSETS.fetch(request);
  },
};

class HttpError extends Error {
  constructor(code, message, extra = {}) { super(message); this.code = code; this.extra = extra; }
}

function json(obj, code = 200) {
  return new Response(JSON.stringify(obj), {
    status: code,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

const now = () => new Date().toISOString();
const rand = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map((b) => b.toString(36).padStart(2, '0')).join('').slice(0, n); };
const newId = (p) => p + Date.now().toString(36) + rand(6);
const newToken = () => crypto.randomUUID().replace(/-/g, '') + rand(8);
const newPin = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return String(a[0] % 1000000).padStart(6, '0'); };

function isDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}

function cleanText(v, max, what) {
  const n = String(v || '').trim().replace(/\s+/g, ' ');
  if (!n) throw new Error(`${what}을(를) 입력해 주세요.`);
  if (n.length > max) throw new Error(`${what}은(는) ${max}자까지예요.`);
  return n;
}

// 내 ID: 앞뒤 공백 제거, 대소문자 구분 없음, 띄어쓰기 불가, 4~20자
function cleanCode(v) {
  const c = String(v || '').trim().toLowerCase();
  if (!c) throw new Error('ID 를 입력해 주세요.');
  if (/\s/.test(c)) throw new Error('ID 에는 띄어쓰기를 쓸 수 없어요.');
  if (c.length < MIN_CODE || c.length > MAX_CODE) throw new Error(`ID 는 ${MIN_CODE}~${MAX_CODE}자예요.`);
  return c;
}
async function codeHash(teamId, code) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${teamId}:${code}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const isYm = (s) => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
// 그 날이 그 달의 몇째 주인지(일요일 시작 달력 줄 번호, 1~6) — 화면의 weekOf 와 같은 계산
function weekOfMonth(date) {
  const d = new Date(`${date}T00:00:00Z`);
  const firstDow = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).getUTCDay();
  return Math.floor((d.getUTCDate() - 1 + firstDow) / 7) + 1;
}
// 모임 날짜 범위(몇째 주): [2,3] → '2,3'. 비었거나 없으면 '' = 그 달 전체
function cleanWeeks(v) {
  if (!Array.isArray(v)) return '';
  return [...new Set(v.map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 6))].sort((a, b) => a - b).join(',');
}

// 호스트(is_owner, 1명) 또는 스태프(is_staff, 여러 명) — 모든 모임·장소 관리 권한(11-30). 팀 설정은 호스트만
const canManage = (me) => !!me && (me.isOwner || me.isStaff);

// 모임 하나 읽기(팀 확인) — 만든 사람·호스트·스태프인지(canEdit)도 같이
async function meetingOf(DB, teamId, id, me) {
  const r = await DB.prepare('SELECT id, ym, title, created_by AS createdBy, conf_date AS confDate, weeks FROM meetings WHERE id = ? AND team_id = ?').bind(String(id || ''), teamId).first();
  if (!r) throw new Error('없는 모임이에요. 새로고침해 주세요.');
  return { ...r, canEdit: !!me && (canManage(me) || r.createdBy === me.id) };
}

function cleanDates(dates) {
  if (!Array.isArray(dates) || !dates.length) throw new Error('날짜가 없어요.');
  const uniq = [...new Set(dates)];
  if (uniq.length > MAX_DATES) throw new Error(`한 번에 ${MAX_DATES}일까지만 넣을 수 있어요.`);
  for (const d of uniq) if (!isDate(d)) throw new Error('날짜 형식이 잘못됐어요.');
  return uniq;
}

// ───────── 횟수 제한 ─────────
async function countRecent(DB, ip, kind, ms) {
  const r = await DB.prepare('SELECT COUNT(*) AS c FROM limits WHERE ip = ? AND kind = ? AND at > ?').bind(ip, kind, Date.now() - ms).first();
  return r ? r.c : 0;
}
async function hit(DB, ip, kind) {
  await DB.batch([
    DB.prepare('INSERT INTO limits (ip, kind, at) VALUES (?, ?, ?)').bind(ip, kind, Date.now()),
    DB.prepare('DELETE FROM limits WHERE at < ?').bind(Date.now() - 86400000),
  ]);
}
async function guardFails(DB, ip, kind, msg) {
  if (await countRecent(DB, ip, kind, 600000) >= FAIL_LIMIT) throw new HttpError(429, msg);
}

// ───────── 팀·세션·나 ─────────
async function sessionOf(DB, token) {
  if (!token) return null;
  const r = await DB.prepare(
    'SELECT s.member_id AS memberId, t.id, t.name, t.pin, t.view_from AS viewFrom, t.view_to AS viewTo, t.count_weekend AS countWeekend FROM sessions s JOIN teams t ON t.id = s.team_id WHERE s.token = ?'
  ).bind(token).first();
  return r ? {
    // countWeekend = 모일 수 있는 날 기준: 0 평일 · 1 평일+주말 · 2 주말(공휴일은 주말로 침)
    team: { id: r.id, name: r.name, pin: r.pin, viewFrom: r.viewFrom || null, viewTo: r.viewTo || null, countWeekend: Number(r.countWeekend) || 0 },
    memberId: r.memberId,
  } : null;
}
async function needTeam(DB, token) {
  const s = await sessionOf(DB, token);
  if (!s) throw new HttpError(401, '팀에 다시 들어와 주세요.', { needTeam: true });
  return s;
}
async function memberCount(DB, teamId) {
  const r = await DB.prepare('SELECT COUNT(*) AS c FROM members WHERE team_id = ?').bind(teamId).first();
  return r ? r.c : 0;
}
async function needMe(DB, token, s) {
  // team.id 도 줌: 이 기기 팀 목록이 ID 넣기 전에도 같은 팀을 알아보게(없으면 PIN 으로 다시 들어올 때마다 줄이 늘었음, 11-27)
  const loginErr = async (msg) => new HttpError(401, msg, { needLogin: true, team: { id: s.team.id, name: s.team.name, pin: s.team.pin }, memberCount: await memberCount(DB, s.team.id) });
  if (!s.memberId) throw await loginErr('내 ID 로 들어와 주세요.');
  const me = await DB.prepare('SELECT id, name, is_owner AS isOwner, is_staff AS isStaff FROM members WHERE id = ? AND team_id = ?').bind(s.memberId, s.team.id).first();
  if (!me) {
    await DB.prepare('UPDATE sessions SET member_id = NULL WHERE token = ?').bind(token).run();
    throw await loginErr('팀원 목록에서 빠졌어요. 다시 등록해 주세요.');
  }
  return { ...me, isOwner: !!me.isOwner, isStaff: !me.isOwner && !!me.isStaff };
}
async function openSession(DB, teamId, memberId = null) {
  const token = newToken();
  await DB.prepare('INSERT INTO sessions (token, team_id, created_at, member_id) VALUES (?, ?, ?, ?)').bind(token, teamId, now(), memberId).run();
  return token;
}
async function nameTaken(DB, teamId, name, exceptId = '') {
  return !!(await DB.prepare('SELECT 1 FROM members WHERE team_id = ? AND name = ? AND id <> ?').bind(teamId, name, exceptId).first());
}
async function codeTaken(DB, teamId, hash, exceptId = '') {
  return !!(await DB.prepare('SELECT 1 FROM members WHERE team_id = ? AND code_hash = ? AND id <> ?').bind(teamId, hash, exceptId).first());
}
// 그 팀원과 기록을 지우고, 그 팀원으로 로그인해 있던 기기는 로그아웃시킨다
function dropMember(DB, memberId) {
  return DB.batch([
    DB.prepare('DELETE FROM offdays WHERE member_id = ?').bind(memberId),
    DB.prepare('DELETE FROM votes WHERE member_id = ?').bind(memberId),
    DB.prepare('DELETE FROM members WHERE id = ?').bind(memberId),
    DB.prepare('UPDATE sessions SET member_id = NULL WHERE member_id = ?').bind(memberId),
  ]);
}

// ── 앱 알림(웹 푸시): 팀원들 기기로 보냄(보낸 사람 본인은 뺌). 응답을 늦추지 않게 ctx.waitUntil 로 뒤에서.
//    받는 기기 = push_subs 의 세션 중 그 팀·로그인된 팀원. 만료된 구독(404/410)은 지움
function notifyTeam(env, ctx, teamId, exceptMemberId, payload) {
  if (!env.VAPID_JWK || !env.VAPID_PUBLIC) return; // 키가 없으면(설정 전) 조용히 건너뜀
  const job = (async () => {
    const { results } = await env.DB.prepare(
      `SELECT ps.endpoint, ps.p256dh, ps.auth, ps.token FROM push_subs ps JOIN sessions s ON s.token = ps.token
       WHERE s.team_id = ? AND s.member_id IS NOT NULL AND s.member_id <> ?`
    ).bind(teamId, exceptMemberId || '').all();
    const seen = new Set();
    for (const sub of results || []) {
      if (seen.has(sub.endpoint)) continue; // 한 기기에 같은 팀 세션이 둘이어도 한 번만
      seen.add(sub.endpoint);
      try {
        const st = await sendPush(env, sub, payload);
        if (st === 404 || st === 410) await env.DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(sub.endpoint).run();
      } catch (e) { /* 한 기기 실패는 넘어감 */ }
    }
  })();
  if (ctx && ctx.waitUntil) ctx.waitUntil(job); else return job;
}
const DOW_KO = ['일', '월', '화', '수', '목', '금', '토'];
const mdKo = (d) => { const x = new Date(`${d}T00:00:00Z`); return `${x.getUTCMonth() + 1}월 ${x.getUTCDate()}일 (${DOW_KO[x.getUTCDay()]})`; };
// 장소 링크: http/https 만, 500자까지. 'naver.me/xx' 처럼 앞을 빼먹었으면 https:// 를 붙여 줌. 비었으면 ''
function cleanUrl(v) {
  let s = String(v || '').trim();
  if (!s) return '';
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = `https://${s}`;
  let u;
  try { u = new URL(s); } catch (e) { throw new Error('링크 주소가 잘못됐어요.'); }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('링크는 http·https 주소만 넣을 수 있어요.');
  if (u.href.length > 500) throw new Error('링크가 너무 길어요(500자까지).');
  return u.href;
}

async function handleApi(request, DB, url, env = {}, ctx = null) {
  const p = url.pathname;
  const m = request.method;
  const token = request.headers.get('X-Token');
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const body = m === 'POST' ? await request.json().catch(() => ({})) : {};

  // ── 팀 만들기: 팀 이름 + 내 ID + 내 이름 → 6자리 PIN 발급, 만든 사람이 호스트
  if (p === '/api/team/create' && m === 'POST') {
    const name = cleanText(body.name, MAX_TEAM, '팀 이름');
    const code = cleanCode(body.code);
    const nick = cleanText(body.nick, MAX_NAME, '이름');
    if (await countRecent(DB, ip, 'create', 3600000) >= CREATE_LIMIT) throw new HttpError(429, '팀을 너무 많이 만들었어요. 잠시 뒤에 다시 해 주세요.');
    let pin = null;
    for (let i = 0; i < 20 && !pin; i++) {
      const c = newPin();
      if (!(await DB.prepare('SELECT 1 FROM teams WHERE pin = ?').bind(c).first())) pin = c;
    }
    if (!pin) throw new Error('PIN 을 만들지 못했어요. 다시 해 주세요.');
    const teamId = newId('t');
    const memberId = newId('m');
    const t = now();
    await DB.batch([
      DB.prepare('INSERT INTO teams (id, name, pin, created_at) VALUES (?, ?, ?, ?)').bind(teamId, name, pin, t),
      DB.prepare('INSERT INTO members (id, team_id, name, created_at, code_hash, is_owner) VALUES (?, ?, ?, ?, ?, 1)').bind(memberId, teamId, nick, t, await codeHash(teamId, code)),
    ]);
    await hit(DB, ip, 'create');
    return json({ token: await openSession(DB, teamId, memberId), team: { id: teamId, name, pin } });
  }

  // ── 팀 들어가기: 팀 PIN (아직 '나'는 없음)
  if (p === '/api/team/join' && m === 'POST') {
    const pin = String(body.pin || '').replace(/\D/g, '');
    await guardFails(DB, ip, 'join_fail', 'PIN 을 너무 많이 틀렸어요. 10분 뒤에 다시 해 주세요.');
    const t = pin.length === 6 ? await DB.prepare('SELECT id, name, pin FROM teams WHERE pin = ?').bind(pin).first() : null;
    if (!t) { await hit(DB, ip, 'join_fail'); throw new Error('그런 PIN 의 팀이 없어요. 숫자 6자리를 확인해 주세요.'); }
    return json({ token: await openSession(DB, t.id), team: t });
  }

  // 여기부터는 팀 PIN 으로 들어온 기기만
  const s = await needTeam(DB, token);
  const team = s.team;

  // 이 기기에서 팀 나가기(토큰만 지움, 팀·기록은 그대로)
  if (p === '/api/team/leave' && m === 'POST') {
    await DB.batch([
      DB.prepare('DELETE FROM push_subs WHERE token = ?').bind(token), // 이 기기 알림도 끊음
      DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token),
    ]);
    return json({ ok: true });
  }

  // ── 내 ID 로 들어가기
  if (p === '/api/me/login' && m === 'POST') {
    await guardFails(DB, ip, 'login_fail', 'ID 를 너무 많이 틀렸어요. 10분 뒤에 다시 해 주세요.');
    const code = cleanCode(body.code);
    const mem = await DB.prepare('SELECT id, name FROM members WHERE team_id = ? AND code_hash = ?').bind(team.id, await codeHash(team.id, code)).first();
    if (!mem) { await hit(DB, ip, 'login_fail'); throw new Error('이 팀에 그런 ID 가 없어요. 처음이면 등록해 주세요.'); }
    await DB.prepare('UPDATE sessions SET member_id = ? WHERE token = ?').bind(mem.id, token).run();
    return json({ ok: true, me: mem });
  }

  // ── 처음 등록: 내 ID + 이름. 호스트가 없는 팀이면 호스트가 된다.
  if (p === '/api/me/register' && m === 'POST') {
    await guardFails(DB, ip, 'login_fail', '잠시 뒤에 다시 해 주세요.');
    const code = cleanCode(body.code);
    const name = cleanText(body.name, MAX_NAME, '이름');
    if (await memberCount(DB, team.id) >= MAX_MEMBERS) throw new Error(`팀원은 ${MAX_MEMBERS}명까지예요.`);
    if (await nameTaken(DB, team.id, name)) throw new Error('같은 이름의 팀원이 이미 있어요. 다른 이름을 써 주세요.');
    const hash = await codeHash(team.id, code);
    // 이미 있는 ID 인지 알려 주는 것도 'ID 맞히기'가 될 수 있어 틀린 횟수로 센다
    if (await codeTaken(DB, team.id, hash)) { await hit(DB, ip, 'login_fail'); throw new Error('쓸 수 없는 ID 예요. 다른 ID 를 정해 주세요.'); }
    const hasOwner = !!(await DB.prepare('SELECT 1 FROM members WHERE team_id = ? AND is_owner = 1').bind(team.id).first());
    const id = newId('m');
    await DB.batch([
      DB.prepare('INSERT INTO members (id, team_id, name, created_at, code_hash, is_owner) VALUES (?, ?, ?, ?, ?, ?)').bind(id, team.id, name, now(), hash, hasOwner ? 0 : 1),
      DB.prepare('UPDATE sessions SET member_id = ? WHERE token = ?').bind(id, token),
    ]);
    return json({ ok: true, me: { id, name, isOwner: !hasOwner } });
  }

  // 여기부터는 내 ID 로 로그인한 팀원만
  const me = await needMe(DB, token, s);

  // 화면 하나에 필요한 것 전부: 팀 + 나 + 팀원 + 기간 안의 안 되는 날
  if (p === '/api/state' && m === 'GET') {
    const from = url.searchParams.get('from');
    const to = url.searchParams.get('to');
    if (!isDate(from) || !isDate(to) || from > to) throw new Error('기간이 잘못됐어요.');
    if ((Date.parse(to) - Date.parse(from)) / 86400000 > MAX_SPAN_DAYS) throw new Error('기간이 너무 길어요.');
    // 모임·투표·장소는 보이는 달력 칸에 걸친 달(앞뒤 달 며칠 포함)의 모임 것만 읽음 — 지난 기록이 쌓여도
    // 30초마다 읽는 양이 늘지 않게(11-27). 앞뒤 달 모임은 달력 칸의 확정 표시·그날 상세에 씀
    const ymFrom = from.slice(0, 7);
    const ymTo = to.slice(0, 7);
    const inRange = 'SELECT id FROM meetings WHERE team_id = ? AND ym BETWEEN ? AND ?';
    const [mem, off, vot, plc, mtg] = await DB.batch([
      DB.prepare('SELECT id, name, is_owner AS isOwner, is_staff AS isStaff FROM members WHERE team_id = ? ORDER BY created_at, name').bind(team.id),
      DB.prepare('SELECT member_id AS memberId, date, kind, note, slot FROM offdays WHERE team_id = ? AND date BETWEEN ? AND ? ORDER BY date').bind(team.id, from, to),
      DB.prepare(`SELECT meeting_id AS meetingId, member_id AS memberId, kind, choice FROM votes WHERE meeting_id IN (${inRange})`).bind(team.id, ymFrom, ymTo),
      DB.prepare(`SELECT id, meeting_id AS meetingId, name, memo, url, created_by AS createdBy FROM places WHERE meeting_id IN (${inRange}) ORDER BY created_at`).bind(team.id, ymFrom, ymTo),
      DB.prepare(`SELECT id, ym, title, created_by AS createdBy, created_at AS createdAt,
                  conf_date AS confDate, conf_time AS confTime, conf_place AS confPlace, conf_by AS confBy, weeks
                  FROM meetings WHERE team_id = ? AND ym BETWEEN ? AND ? ORDER BY ym, created_at`).bind(team.id, ymFrom, ymTo),
    ]);
    const members = (mem.results || []).map((x) => ({ ...x, isOwner: !!x.isOwner, isStaff: !x.isOwner && !!x.isStaff }));
    return json({ team, me, members, offdays: off.results || [], votes: vot.results || [], places: plc.results || [], meetings: mtg.results || [] });
  }

  if (p === '/api/me/logout' && m === 'POST') {
    await DB.batch([
      DB.prepare('UPDATE sessions SET member_id = NULL WHERE token = ?').bind(token),
      DB.prepare('DELETE FROM push_subs WHERE token = ?').bind(token), // 다른 사람이 이 기기로 들어와도 내 알림이 안 가게
    ]);
    return json({ ok: true });
  }

  // ── 앱 알림 켜기·끄기·상태·시험(이 기기 세션 기준)
  if (p === '/api/push/subscribe' && m === 'POST') {
    const ep = String(body.endpoint || '');
    const k = body.keys || {};
    if (!/^https:\/\//.test(ep) || ep.length > 1000 || !k.p256dh || !k.auth || String(k.p256dh).length > 200 || String(k.auth).length > 100) throw new Error('알림 구독 정보가 잘못됐어요.');
    await DB.prepare(`INSERT INTO push_subs (endpoint, token, p256dh, auth, created_at) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT(endpoint, token) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth`).bind(ep, token, String(k.p256dh), String(k.auth), now()).run();
    return json({ ok: true });
  }
  if (p === '/api/push/unsubscribe' && m === 'POST') {
    await DB.prepare('DELETE FROM push_subs WHERE endpoint = ? AND token = ?').bind(String(body.endpoint || ''), token).run();
    return json({ ok: true });
  }
  if (p === '/api/push/status' && m === 'POST') {
    const on = !!(await DB.prepare('SELECT 1 FROM push_subs WHERE endpoint = ? AND token = ?').bind(String(body.endpoint || ''), token).first());
    return json({ on, ready: !!(env.VAPID_JWK && env.VAPID_PUBLIC), key: env.VAPID_PUBLIC || '' });
  }
  if (p === '/api/push/test' && m === 'POST') {
    const sub = await DB.prepare('SELECT endpoint, p256dh, auth FROM push_subs WHERE endpoint = ? AND token = ?').bind(String(body.endpoint || ''), token).first();
    if (!sub) throw new Error('이 기기는 알림이 꺼져 있어요.');
    if (!env.VAPID_JWK) throw new Error('서버에 알림 키가 아직 없어요.');
    const st = await sendPush(env, sub, { title: `MOYEO · ${team.name}`, body: '알림이 잘 와요. 새 모임·모임 확정 때 알려 드릴게요.', tag: 'moyeo-test', url: '/' });
    if (st === 404 || st === 410) { await DB.prepare('DELETE FROM push_subs WHERE endpoint = ?').bind(sub.endpoint).run(); throw new Error('알림 구독이 만료됐어요. 알림을 다시 켜 주세요.'); }
    if (st < 200 || st >= 300) throw new Error(`알림을 보내지 못했어요(${st}).`);
    return json({ ok: true });
  }

  if (p === '/api/me/rename' && m === 'POST') {
    const name = cleanText(body.name, MAX_NAME, '이름');
    if (await nameTaken(DB, team.id, name, me.id)) throw new Error('같은 이름의 팀원이 이미 있어요.');
    await DB.prepare('UPDATE members SET name = ? WHERE id = ?').bind(name, me.id).run();
    return json({ ok: true });
  }

  if (p === '/api/me/code' && m === 'POST') {
    await guardFails(DB, ip, 'login_fail', '잠시 뒤에 다시 해 주세요.');
    const code = cleanCode(body.code);
    const hash = await codeHash(team.id, code);
    if (await codeTaken(DB, team.id, hash, me.id)) { await hit(DB, ip, 'login_fail'); throw new Error('쓸 수 없는 ID 예요. 다른 ID 를 정해 주세요.'); }
    await DB.prepare('UPDATE members SET code_hash = ? WHERE id = ?').bind(hash, me.id).run();
    return json({ ok: true });
  }

  // 팀에서 탈퇴(내 기록까지 지움). 호스트는 혼자일 때만(스태프는 그냥 탈퇴).
  if (p === '/api/me/withdraw' && m === 'POST') {
    if (me.isOwner && (await memberCount(DB, team.id)) > 1) throw new Error('호스트는 탈퇴하기 전에 다른 팀원에게 호스트를 넘겨 주세요.');
    await dropMember(DB, me.id);
    return json({ ok: true });
  }
  // 스태프 스스로 내려놓기
  if (p === '/api/me/unstaff' && m === 'POST') {
    if (!me.isStaff) throw new Error('스태프가 아니에요.');
    await DB.prepare('UPDATE members SET is_staff = 0 WHERE id = ?').bind(me.id).run();
    return json({ ok: true });
  }

  // ── 호스트만(팀 설정) — 스태프는 모임·장소 관리만(사용자 요청 11-30)
  if (p === '/api/team/rename' && m === 'POST') {
    if (!me.isOwner) throw new HttpError(403, '팀 이름은 호스트만 바꿀 수 있어요.');
    const name = cleanText(body.name, MAX_TEAM, '팀 이름');
    await DB.prepare('UPDATE teams SET name = ? WHERE id = ?').bind(name, team.id).run();
    return json({ ok: true });
  }

  // ── 호스트만: 팀원 빼기·스태프 지정/해제·호스트 넘기기
  if (p === '/api/member/remove' && m === 'POST') {
    if (!me.isOwner) throw new HttpError(403, '팀원은 호스트만 뺄 수 있어요.');
    const target = await DB.prepare('SELECT id FROM members WHERE id = ? AND team_id = ?').bind(String(body.id || ''), team.id).first();
    if (!target) throw new Error('없는 팀원이에요. 새로고침해 주세요.');
    if (target.id === me.id) throw new Error('나는 뺄 수 없어요.');
    await dropMember(DB, target.id);
    return json({ ok: true });
  }

  // 기간 범위 정하기: 'YYYY-MM' ~ 'YYYY-MM'(최대 12개월). 둘 다 비우면 범위 없앰(오늘부터 N주 방식).
  if (p === '/api/team/period' && m === 'POST') {
    if (!me.isOwner) throw new HttpError(403, '기간 범위는 호스트만 정할 수 있어요.');
    let from = body.from || null;
    let to = body.to || null;
    if (!from && !to) {
      await DB.prepare('UPDATE teams SET view_from = NULL, view_to = NULL WHERE id = ?').bind(team.id).run();
      return json({ ok: true, viewFrom: null, viewTo: null });
    }
    from = from || to; to = to || from;
    const ym = /^\d{4}-(0[1-9]|1[0-2])$/;
    if (!ym.test(from) || !ym.test(to)) throw new Error('달 형식이 잘못됐어요.');
    if (from > to) throw new Error('시작 달이 끝 달보다 늦어요.');
    const months = (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5)) - Number(from.slice(5)) + 1;
    if (months > 12) throw new Error('기간 범위는 12개월까지 정할 수 있어요.');
    await DB.prepare('UPDATE teams SET view_from = ?, view_to = ? WHERE id = ?').bind(from, to, team.id).run();
    return json({ ok: true, viewFrom: from, viewTo: to });
  }

  // 모일 수 있는 날 기준(팀 공통, 호스트만): mode 0 평일 · 1 평일+주말 · 2 주말. (예전 on=true/false 도 받음)
  if (p === '/api/team/weekend' && m === 'POST') {
    if (!me.isOwner) throw new HttpError(403, '모일 수 있는 날 기준은 호스트만 정할 수 있어요.');
    const mode = body.mode !== undefined ? Number(body.mode) : (body.on ? 1 : 0);
    if (![0, 1, 2].includes(mode)) throw new Error('기준이 잘못됐어요.');
    await DB.prepare('UPDATE teams SET count_weekend = ? WHERE id = ?').bind(mode, team.id).run();
    return json({ ok: true, countWeekend: mode });
  }

  // 호스트 넘기기: 한 문장으로 바꿔 호스트가 늘 한 명만 남게 한다. 넘긴 사람은 스태프가 됨(관리 권한은 그대로),
  // 받은 사람은 스태프 표시를 뗌
  if (p === '/api/team/transfer' && m === 'POST') {
    if (!me.isOwner) throw new HttpError(403, '호스트만 넘길 수 있어요.');
    const target = await DB.prepare('SELECT id, name FROM members WHERE id = ? AND team_id = ?').bind(String(body.id || ''), team.id).first();
    if (!target) throw new Error('없는 팀원이에요. 새로고침해 주세요.');
    if (target.id === me.id) throw new Error('이미 호스트예요.');
    await DB.prepare(`UPDATE members SET is_owner = CASE WHEN id = ? THEN 1 ELSE 0 END,
      is_staff = CASE WHEN id = ? THEN 0 WHEN id = ? THEN 1 ELSE is_staff END WHERE team_id = ?`).bind(target.id, target.id, me.id, team.id).run();
    return json({ ok: true, owner: target });
  }
  // 스태프 지정·해제(호스트만, 여러 명 가능)
  if (p === '/api/member/staff' && m === 'POST') {
    if (!me.isOwner) throw new HttpError(403, '스태프는 호스트만 정할 수 있어요.');
    const target = await DB.prepare('SELECT id, name, is_owner AS isOwner FROM members WHERE id = ? AND team_id = ?').bind(String(body.id || ''), team.id).first();
    if (!target) throw new Error('없는 팀원이에요. 새로고침해 주세요.');
    if (target.isOwner) throw new Error('호스트는 스태프로 정할 수 없어요.');
    const on = !!body.on;
    await DB.prepare('UPDATE members SET is_staff = ? WHERE id = ?').bind(on ? 1 : 0, target.id).run();
    return json({ ok: true, staff: on });
  }

  // ── 모임: 달마다 여러 개. 팀원 누구나 만들고, 만든 사람·호스트·스태프만 이름 바꾸기·지우기·확정·확정 풀기
  if (p === '/api/meeting/add' && m === 'POST') {
    const ym = String(body.ym || '');
    if (!isYm(ym)) throw new Error('달이 잘못됐어요.');
    const title = cleanText(body.title, MAX_MEET_TITLE, '모임 이름');
    const cnt = await DB.prepare('SELECT COUNT(*) AS c FROM meetings WHERE team_id = ? AND ym = ?').bind(team.id, ym).first();
    if (cnt && cnt.c >= MAX_MEETINGS) throw new Error(`한 달에 모임은 ${MAX_MEETINGS}개까지예요.`);
    if (await DB.prepare('SELECT 1 FROM meetings WHERE team_id = ? AND ym = ? AND title = ?').bind(team.id, ym, title).first()) throw new Error('이 달에 같은 이름의 모임이 이미 있어요.');
    const weeks = cleanWeeks(body.weeks); // 몇째 주 범위(안 고르면 그 달 전체)
    const id = newId('mt');
    await DB.prepare('INSERT INTO meetings (id, team_id, ym, title, created_by, created_at, weeks) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, team.id, ym, title, me.id, now(), weeks).run();
    // 앱 알림: 만든 사람 빼고 팀원 모두에게(사용자 요청 11-30)
    notifyTeam(env, ctx, team.id, me.id, { title: `MOYEO · ${team.name}`, body: `${me.name}님이 '${title}' 모임 투표를 열었어요. 날짜·시간대·장소를 골라 주세요.`, tag: `meet-${id}`, url: '/' });
    return json({ ok: true, meeting: { id, ym, title, createdBy: me.id, weeks } });
  }
  // 모임 고치기: 이름(+ weeks 를 보내면 날짜 범위도). 범위 밖 날짜에 낸 표는 남겨 두고 화면에서 안 셈(범위를 되돌리면 다시 보임)
  if (p === '/api/meeting/rename' && m === 'POST') {
    const mt = await meetingOf(DB, team.id, body.id, me);
    if (!mt.canEdit) throw new HttpError(403, '모임 이름은 만든 사람이나 호스트·스태프만 바꿀 수 있어요.');
    const title = cleanText(body.title, MAX_MEET_TITLE, '모임 이름');
    if (await DB.prepare('SELECT 1 FROM meetings WHERE team_id = ? AND ym = ? AND title = ? AND id <> ?').bind(team.id, mt.ym, title, mt.id).first()) throw new Error('이 달에 같은 이름의 모임이 이미 있어요.');
    const weeks = 'weeks' in body ? cleanWeeks(body.weeks) : mt.weeks;
    await DB.prepare('UPDATE meetings SET title = ?, weeks = ? WHERE id = ?').bind(title, weeks, mt.id).run();
    return json({ ok: true });
  }
  if (p === '/api/meeting/delete' && m === 'POST') {
    const mt = await meetingOf(DB, team.id, body.id, me);
    if (!mt.canEdit) throw new HttpError(403, '모임은 만든 사람이나 호스트·스태프만 지울 수 있어요.');
    await DB.batch([
      DB.prepare('DELETE FROM votes WHERE meeting_id = ?').bind(mt.id),
      DB.prepare('DELETE FROM places WHERE meeting_id = ?').bind(mt.id),
      DB.prepare('DELETE FROM meetings WHERE id = ?').bind(mt.id),
    ]);
    return json({ ok: true });
  }
  // 확정: 그 달 날짜 + 점심/저녁 + (있으면) 그 모임 장소. 확정하면 투표는 닫힘
  if (p === '/api/meeting/confirm' && m === 'POST') {
    const mt = await meetingOf(DB, team.id, body.id, me);
    if (!mt.canEdit) throw new HttpError(403, '확정은 모임을 만든 사람이나 호스트·스태프만 할 수 있어요.');
    const date = String(body.date || '');
    if (!isDate(date) || date.slice(0, 7) !== mt.ym) throw new Error('이 모임 달의 날짜를 골라 주세요.');
    const time = String(body.time || '');
    if (!TIMES.includes(time)) throw new Error('시간대를 골라 주세요.');
    const place = body.place ? String(body.place) : null;
    if (place && !(await DB.prepare('SELECT 1 FROM places WHERE id = ? AND meeting_id = ?').bind(place, mt.id).first())) throw new Error('없는 장소예요. 새로고침해 주세요.');
    await DB.prepare('UPDATE meetings SET conf_date = ?, conf_time = ?, conf_place = ?, conf_by = ?, conf_at = ? WHERE id = ?')
      .bind(date, time, place, me.id, now(), mt.id).run();
    // 앱 알림: 확정한 사람 빼고 팀원 모두에게 '언제·어디서'(사용자 요청 11-30)
    const pl = place ? await DB.prepare('SELECT name FROM places WHERE id = ?').bind(place).first() : null;
    const what = [mdKo(date), time === 'lunch' ? '점심' : '저녁', pl ? pl.name : '장소 미정'].join(' · ');
    notifyTeam(env, ctx, team.id, me.id, { title: `MOYEO · ${team.name}`, body: `'${mt.title}' 모임이 확정됐어요 · ${what}`, tag: `conf-${mt.id}`, url: '/' });
    return json({ ok: true });
  }
  if (p === '/api/meeting/unconfirm' && m === 'POST') {
    const mt = await meetingOf(DB, team.id, body.id, me);
    if (!mt.canEdit) throw new HttpError(403, '확정은 모임을 만든 사람이나 호스트·스태프만 풀 수 있어요.');
    await DB.prepare('UPDATE meetings SET conf_date = NULL, conf_time = NULL, conf_place = NULL, conf_by = NULL, conf_at = NULL WHERE id = ?').bind(mt.id).run();
    return json({ ok: true });
  }

  // ── 투표(모임별): 날짜(그 모임 달의 'YYYY-MM-DD') · 시간대(lunch|dinner) · 장소(그 모임 장소 id).
  //    여러 개 고르기, on=false 면 취소. 확정된 모임은 투표가 닫힘.
  if (p === '/api/vote' && m === 'POST') {
    const mt = await meetingOf(DB, team.id, body.meetingId, me);
    if (mt.confDate) throw new Error('확정된 모임이에요. 투표하려면 확정을 풀어 주세요.');
    const kind = String(body.kind || '');
    const choice = String(body.choice || '');
    if (kind === 'date') {
      if (!isDate(choice) || choice.slice(0, 7) !== mt.ym) throw new Error('날짜가 잘못됐어요.');
      if (body.on && mt.weeks && !mt.weeks.split(',').includes(String(weekOfMonth(choice)))) throw new Error('이 모임의 날짜 범위(몇째 주) 밖이에요. 새로고침해 주세요.');
    }
    else if (kind === 'time') { if (!TIMES.includes(choice)) throw new Error('시간대가 잘못됐어요.'); }
    else if (kind === 'place') {
      if (!(await DB.prepare('SELECT 1 FROM places WHERE id = ? AND meeting_id = ?').bind(choice, mt.id).first())) throw new Error('없는 장소예요. 새로고침해 주세요.');
    } else throw new Error('투표 종류가 잘못됐어요.');
    if (body.on) {
      await DB.prepare('INSERT INTO votes (meeting_id, team_id, member_id, kind, choice, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(meeting_id, member_id, kind, choice) DO NOTHING')
        .bind(mt.id, team.id, me.id, kind, choice, now()).run();
    } else {
      await DB.prepare('DELETE FROM votes WHERE meeting_id = ? AND member_id = ? AND kind = ? AND choice = ?').bind(mt.id, me.id, kind, choice).run();
    }
    return json({ ok: true });
  }

  // ── 장소 후보(모임별): 누구나 올림, 올린 사람·호스트·스태프만 지움(지우면 그 장소 표도 지움)
  // ── 장소 올리기: meetingId(지금 보는 모임)는 꼭 올리고, alsoIds(같은 달 다른 모임)는 올릴 수 있는 곳만 같이 올림
  //    다른 모임 중 확정됐거나·같은 이름이 있거나·꽉 찬 곳은 건너뛰고 skipped 로 알려 줌
  if (p === '/api/place/add' && m === 'POST') {
    const mt = await meetingOf(DB, team.id, body.meetingId, me);
    const name = cleanText(body.name, MAX_PLACE, '장소 이름');
    const memo = String(body.memo || '').trim().replace(/\s+/g, ' ').slice(0, MAX_NOTE);
    const link = cleanUrl(body.url); // 링크(선택, 사용자 요청 11-30) — 투표 칸에서 새 탭으로 열림
    const why = async (mid) => {
      const cnt = await DB.prepare('SELECT COUNT(*) AS c FROM places WHERE meeting_id = ?').bind(mid).first();
      if (cnt && cnt.c >= MAX_PLACES) return `장소 ${MAX_PLACES}개가 꽉 참`;
      if (await DB.prepare('SELECT 1 FROM places WHERE meeting_id = ? AND name = ?').bind(mid, name).first()) return '같은 이름이 있음';
      return '';
    };
    const w0 = await why(mt.id);
    if (w0) throw new Error(w0 === '같은 이름이 있음' ? '이 모임에 같은 이름의 장소가 이미 있어요.' : `장소 후보는 모임마다 ${MAX_PLACES}개까지예요.`);
    const t = now();
    const ins = DB.prepare('INSERT INTO places (id, team_id, meeting_id, name, memo, created_by, created_at, url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    const id = newId('p');
    const stmts = [ins.bind(id, team.id, mt.id, name, memo, me.id, t, link)];
    const added = [mt.id];
    const skipped = [];
    const also = [...new Set((Array.isArray(body.alsoIds) ? body.alsoIds : []).map((x) => String(x || '')))].filter((x) => x && x !== mt.id).slice(0, MAX_MEETINGS);
    for (const mid of also) {
      const o = await DB.prepare('SELECT id, ym, title, conf_date AS confDate FROM meetings WHERE id = ? AND team_id = ?').bind(mid, team.id).first();
      if (!o || o.ym !== mt.ym) continue; // 같은 달 모임만
      const w = o.confDate ? '확정됨' : await why(o.id);
      if (w) { skipped.push({ id: o.id, title: o.title, why: w }); continue; }
      stmts.push(ins.bind(newId('p'), team.id, o.id, name, memo, me.id, t, link));
      added.push(o.id);
    }
    await DB.batch(stmts);
    return json({ ok: true, place: { id, meetingId: mt.id, name, memo, url: link, createdBy: me.id }, added, skipped });
  }
  // 장소 고치기(이름·메모·링크): 올린 사람·호스트·스태프(사용자 요청 11-30). 표는 장소 id 에 붙어 있어 그대로 남음.
  // 확정된 모임의 장소는 못 고침(확정 내용이 바뀌지 않게)
  if (p === '/api/place/update' && m === 'POST') {
    const pl = await DB.prepare('SELECT id, meeting_id AS meetingId, created_by AS createdBy FROM places WHERE id = ? AND team_id = ?').bind(String(body.id || ''), team.id).first();
    if (!pl) throw new Error('없는 장소예요. 새로고침해 주세요.');
    if (pl.createdBy !== me.id && !canManage(me)) throw new HttpError(403, '장소는 올린 사람이나 호스트·스태프만 고칠 수 있어요.');
    const mt = await DB.prepare('SELECT conf_date AS confDate FROM meetings WHERE id = ?').bind(pl.meetingId).first();
    if (mt && mt.confDate) throw new Error('확정된 모임의 장소는 고칠 수 없어요. 확정을 풀고 고쳐 주세요.');
    const name = cleanText(body.name, MAX_PLACE, '장소 이름');
    const memo = String(body.memo || '').trim().replace(/\s+/g, ' ').slice(0, MAX_NOTE);
    const link = cleanUrl(body.url);
    if (await DB.prepare('SELECT 1 FROM places WHERE meeting_id = ? AND name = ? AND id <> ?').bind(pl.meetingId, name, pl.id).first()) throw new Error('이 모임에 같은 이름의 장소가 이미 있어요.');
    await DB.prepare('UPDATE places SET name = ?, memo = ?, url = ? WHERE id = ?').bind(name, memo, link, pl.id).run();
    return json({ ok: true, place: { id: pl.id, name, memo, url: link } });
  }
  if (p === '/api/place/delete' && m === 'POST') {
    const pl = await DB.prepare('SELECT id, meeting_id AS meetingId, created_by AS createdBy FROM places WHERE id = ? AND team_id = ?').bind(String(body.id || ''), team.id).first();
    if (!pl) throw new Error('없는 장소예요. 새로고침해 주세요.');
    if (pl.createdBy !== me.id && !canManage(me)) throw new HttpError(403, '장소는 올린 사람이나 호스트·스태프만 지울 수 있어요.');
    await DB.batch([
      DB.prepare("DELETE FROM votes WHERE meeting_id = ? AND kind = 'place' AND choice = ?").bind(pl.meetingId, pl.id),
      DB.prepare('UPDATE meetings SET conf_place = NULL WHERE id = ? AND conf_place = ?').bind(pl.meetingId, pl.id),
      DB.prepare('DELETE FROM places WHERE id = ?').bind(pl.id),
    ]);
    return json({ ok: true });
  }

  // ── 내 안 되는 날 넣기(여러 날짜 한 번에). 이미 있으면 종류·메모·시간대만 바꾼다.
  //    slot: all(종일) | lunch(점심만 안 됨) | dinner(저녁만 안 됨)
  if (p === '/api/off/set' && m === 'POST') {
    const dates = cleanDates(body.dates);
    const kind = KINDS.includes(body.kind) ? body.kind : 'vac';
    const slot = SLOTS.includes(body.slot) ? body.slot : 'all';
    const note = String(body.note || '').trim().slice(0, MAX_NOTE);
    const t = now();
    const stmt = DB.prepare(
      `INSERT INTO offdays (team_id, member_id, date, kind, note, updated_at, slot) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(member_id, date) DO UPDATE SET kind = excluded.kind, note = excluded.note, updated_at = excluded.updated_at, slot = excluded.slot`
    );
    await DB.batch(dates.map((d) => stmt.bind(team.id, me.id, d, kind, note, t, slot)));
    return json({ ok: true, count: dates.length });
  }

  // ── 내 안 되는 날 지우기(= 다시 되는 날로)
  if (p === '/api/off/clear' && m === 'POST') {
    const dates = cleanDates(body.dates);
    const stmt = DB.prepare('DELETE FROM offdays WHERE member_id = ? AND date = ?');
    await DB.batch(dates.map((d) => stmt.bind(me.id, d)));
    return json({ ok: true, count: dates.length });
  }

  return json({ error: '없는 주소예요.' }, 404);
}
