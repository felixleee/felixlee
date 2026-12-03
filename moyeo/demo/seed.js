// 체험판 가상 팀 — 실제 API(worker.js)를 그대로 불러 만든다. 이름 · 일정 · 장소는 모두 지어낸 것.
// 날짜는 '오늘' 기준(이번 달 · 다음 달 평일)이라 언제 열어도 달력에 일정이 보인다.
// call(path, init) → Response, 반환값 = 호스트 세션 토큰

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const ymOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
/** 그 달의 평일(월~금) 날짜들 */
const weekdays = (y, m) => {
  const out = [];
  for (let d = new Date(y, m, 1); d.getMonth() === m; d.setDate(d.getDate() + 1)) if (d.getDay() % 6) out.push(ymd(d));
  return out;
};
/** worker.js 의 weekOfMonth 와 같은 계산 (일요일 시작 달력의 몇째 줄) */
const weekOfMonth = (s) => {
  const d = new Date(`${s}T00:00:00Z`);
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).getUTCDay();
  return Math.floor((d.getUTCDate() - 1 + first) / 7) + 1;
};

export async function seedDemo(call) {
  const api = async (path, body, token) => {
    const r = await call(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Token': token } : {}) },
      body: JSON.stringify(body),
    });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error(`${path}: ${j.error}`);
    return j;
  };

  const now = new Date();
  const W = weekdays(now.getFullYear(), now.getMonth()); // 이번 달 평일 (20~23일)
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const N = weekdays(next.getFullYear(), next.getMonth());
  const ym = ymOf(now);
  const nym = ymOf(next);

  // 1) 호스트가 팀을 만들고, 팀원들이 PIN 으로 들어와 등록
  const host = await api('/api/team/create', { name: '디자인·개발팀', code: 'haneul', nick: '하늘' });
  const tk = { 하늘: host.token };
  for (const [name, code] of [['서준', 'seojun'], ['도윤', 'doyun'], ['지우', 'jiwoo'], ['민서', 'minseo'], ['유진', 'yujin'], ['태오', 'taeo']]) {
    const j = await api('/api/team/join', { pin: host.team.pin });
    await api('/api/me/register', { code, name }, j.token);
    tk[name] = j.token;
  }

  // 2) 안 되는 날 — 평일 순번(W[i])으로 흩어 둠
  const off = [
    ['하늘', [W[1]], 'personal', 'dinner', '가족 모임'],
    ['하늘', W.slice(-3), 'vac', 'all', '휴가'],
    ['서준', W.slice(3, 6), 'vac', 'all', '연차'],
    ['서준', [W[14]], 'trip', 'all', '고객사 출장'],
    ['도윤', [W[6]], 'edu', 'all', '사내 교육'],
    ['도윤', [W[11]], 'personal', 'dinner', ''],
    ['지우', W.slice(8, 10), 'vac', 'all', '반차 포함'],
    ['지우', [W[15]], 'personal', 'lunch', '병원'],
    ['민서', [W[7]], 'trip', 'all', '외근'],
    ['민서', [W[12]], 'etc', 'dinner', ''],
    ['유진', W.slice(16, 19), 'vac', 'all', '여행'],
    ['태오', [W[5]], 'edu', 'all', '세미나'],
    ['태오', [W[13]], 'personal', 'lunch', ''],
    ['서준', N.slice(2, 4), 'vac', 'all', ''],
    ['민서', [N[7]], 'trip', 'all', ''],
  ];
  for (const [who, dates, kind, slot, note] of off) await api('/api/off/set', { dates: dates.filter(Boolean), kind, slot, note }, tk[who]);

  // 3) 모임 — 확정된 점심, 투표 중인 회식, 다음 달 점심
  const lunch = (await api('/api/meeting/add', { ym, title: '팀 점심' }, tk.하늘)).meeting;
  const partyDates = [W[10], W[11], W[12]];
  const party = (await api('/api/meeting/add', { ym, title: '팀 회식', weeks: [...new Set(partyDates.map(weekOfMonth))] }, tk.하늘)).meeting;
  const later = (await api('/api/meeting/add', { ym: nym, title: '다음 달 점심' }, tk.서준)).meeting;

  const place = async (who, mt, name, memo) => (await api('/api/place/add', { meetingId: mt.id, name, memo }, tk[who])).place.id;
  const pLunch = await place('하늘', lunch, '회사 앞 쌀국수', '4인 테이블 2개');
  await place('도윤', lunch, '1층 샐러드 가게', '');
  const pA = await place('지우', party, '역 근처 고깃집', '룸 예약 가능');
  const pB = await place('민서', party, '골목 이탈리안', '코스 1인 3만 원대');
  const pC = await place('하늘', party, '한옥 한정식', '조용한 방');
  await place('서준', later, '회사 앞 쌀국수', '');

  const vote = (who, mt, kind, choice) => api('/api/vote', { meetingId: mt.id, kind, choice, on: true }, tk[who]);
  for (const w of ['하늘', '서준', '도윤', '지우', '태오']) {
    await vote(w, lunch, 'date', W[2]);
    await vote(w, lunch, 'time', 'lunch');
    await vote(w, lunch, 'place', pLunch);
  }
  await api('/api/meeting/confirm', { id: lunch.id, date: W[2], time: 'lunch', place: pLunch }, tk.하늘);

  const [d1, d2, d3] = partyDates;
  const partyVotes = {
    하늘: [[d1, d2], ['dinner'], [pA, pC]],
    서준: [[d1, d2, d3], ['dinner'], [pA]],
    도윤: [[d1, d3], ['dinner'], [pB, pA]],
    지우: [[d1, d2], ['lunch', 'dinner'], [pC]],
    태오: [[d2, d3], ['dinner'], [pA, pB]],
  };
  for (const [w, [dates, times, places]] of Object.entries(partyVotes)) {
    for (const d of dates) await vote(w, party, 'date', d);
    for (const t of times) await vote(w, party, 'time', t);
    for (const p of places) await vote(w, party, 'place', p);
  }
  await vote('서준', later, 'date', N[4]);
  await vote('민서', later, 'date', N[4]);

  return host.token;
}
