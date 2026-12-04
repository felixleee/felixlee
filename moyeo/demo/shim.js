// MOYEO 포트폴리오 체험판 — 서버(Cloudflare Workers + D1) 대신 브라우저 안에서 같은 src/worker.js 를 돌린다.
// - 화면(index.html)이 부르는 /api/* 를 가로채 worker 에 넘기고, D1 자리에는 sql.js(브라우저 SQLite)를 끼운다
// - 데이터는 이 브라우저의 IndexedDB 에만. 처음 열면 가상 팀(demo/seed.js)을 만들고 그 팀 호스트로 들어가 있다
// - 앱 알림(웹 푸시) · 홈 화면 설치는 실제 서버가 있어야 해서 체험판에서는 뺀다 (demo/build.mjs)
// - /api 요청은 Service Worker(MSW)를 거쳐 응답한다 → DevTools Network 탭에 실제 요청 · 응답처럼 찍힘.
//   Service Worker 를 못 쓰면(강력 새로 고침 · 막힌 브라우저) 화면 안에서 바로 응답한다 (Network 탭에는 안 찍힘)
// 페이지 스크립트보다 먼저, 일반 스크립트로 읽혀야 한다 — 첫 /api 요청 전에 fetch 를 바꿔 두려고.
// 체험판 빌드에만 들어가는 파일 — 실제 서비스(src/ · public/)는 이 파일을 읽지 않는다.
(() => {
  const HERE = new URL('.', document.currentScript.src); // …/demo/
  const IDB = 'moyeo-demo';
  const SEEDED = 'moyeo_demo_seeded';
  const HOST_TOKEN = 'demo0host0token0moyeo0portfolio000000';
  /** 처음으로 되돌릴 때 지우는 화면 쪽 저장값 (index.html 의 store 키) */
  const PAGE_KEYS = ['my_token', 'my_teams', 'my_kind', 'my_theme', 'pending_pin', 'refresh_every'];

  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} },
  };

  // 처음 열면 가상 팀 호스트로 — 화면 스크립트가 시작하자마자 my_token 을 읽으므로 지금 넣어 둔다
  if (!ls.get(SEEDED)) ls.set('my_token', JSON.stringify(HOST_TOKEN));

  // ── IndexedDB 에 DB 파일 한 개를 통째로 저장
  const idb = (mode, fn) => new Promise((ok, no) => {
    const open = indexedDB.open(IDB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore('f');
    open.onerror = () => no(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('f', mode);
      const req = fn(tx.objectStore('f'));
      tx.oncomplete = () => { open.result.close(); ok(req && req.result); };
      tx.onerror = () => { open.result.close(); no(tx.error); };
    };
  });
  const load = () => idb('readonly', (s) => s.get('db')).catch(() => null);
  const save = (bytes) => idb('readwrite', (s) => s.put(bytes, 'db')).catch(() => {});

  // ── D1 흉내: prepare().bind().first()/all()/run(), batch() — worker.js 가 쓰는 만큼만
  function makeD1(db, onWrite) {
    const clean = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
    const exec = (sql, params, mode) => {
      const st = db.prepare(sql);
      try {
        if (params.length) st.bind(params.map(clean));
        if (mode === 'run') {
          while (st.step()) { /* RETURNING 없음 — 끝까지 */ }
          return { success: true, meta: { changes: db.getRowsModified() } };
        }
        const rows = [];
        while (st.step()) rows.push(st.getAsObject());
        return mode === 'first' ? rows[0] ?? null : { success: true, results: rows };
      } finally {
        st.free();
      }
    };
    const isRead = (sql) => /^\s*(SELECT|WITH)\b/i.test(sql);
    const stmt = (sql, params = []) => ({
      sql,
      params,
      bind: (...a) => stmt(sql, a),
      first: async (col) => { const r = exec(sql, params, 'first'); return col && r ? r[col] : r; },
      all: async () => exec(sql, params, 'all'),
      run: async () => { const r = exec(sql, params, 'run'); onWrite(); return r; },
    });
    return {
      prepare: (sql) => stmt(sql),
      batch: async (list) => {
        db.run('BEGIN');
        try {
          const out = list.map((s) => exec(s.sql, s.params, isRead(s.sql) ? 'all' : 'run'));
          db.run('COMMIT');
          if (list.some((s) => !isRead(s.sql))) onWrite();
          return out;
        } catch (e) {
          db.run('ROLLBACK');
          throw e;
        }
      },
      exec: async (sql) => { db.exec(sql); onWrite(); return { count: 1 }; },
    };
  }

  const ready = (async () => {
    const SQL = await initSqlJs({ locateFile: (f) => new URL(f, HERE).href });
    const saved = await load();
    // 저장본이 없거나, 체험판 표시가 지워졌으면(브라우저 저장값만 지운 경우) 새로 만든다
    const fresh = !saved || !ls.get(SEEDED);
    if (fresh) ls.set('my_token', JSON.stringify(HOST_TOKEN));
    const db = fresh ? new SQL.Database() : new SQL.Database(new Uint8Array(saved));
    let timer = 0;
    const persist = () => { clearTimeout(timer); timer = setTimeout(() => save(db.export()), 150); };
    const env = { DB: makeD1(db, persist) }; // VAPID 키가 없으니 worker 가 알림 보내기를 건너뜀
    const worker = (await import(new URL('worker.js', HERE).href)).default;
    /** 요청 하나를 브라우저 안에서 실제 서버 코드로 처리 (MSW 핸들러 · 시드 · Service Worker 없을 때 공용) */
    const handle = (req) => worker.fetch(req, env, { waitUntil() {} });
    const call = (path, init) => handle(new Request(new URL(path, location.origin).href, init));
    if (fresh) {
      db.exec(await (await fetch(new URL('schema.sql', HERE))).text());
      const { seedDemo } = await import(new URL('seed.js', HERE).href);
      const hostToken = await seedDemo(call);
      db.run('UPDATE sessions SET token = ? WHERE token = ?', [HOST_TOKEN, hostToken]);
      await save(db.export());
      ls.set(SEEDED, '1');
    }
    // 가상 팀을 만드는 요청(시드)은 화면 안에서 끝냈고, 이제부터 화면이 보내는 요청만 Service Worker 로
    return { call, viaSW: await startMsw(handle) };
  })();

  // ── Service Worker(MSW): 페이지가 진짜로 보낸 /api 요청을 받아 handle() 의 응답을 돌려준다
  //    등록 범위는 체험판 폴더(…/moyeo/)뿐 — 포트폴리오의 다른 화면 · 실제 서비스 주소와는 상관없음
  async function startMsw(handle) {
    const M = window.MoyeoMsw; // demo/msw.js (build.mjs 가 msw 에서 setupWorker · http 만 묶음)
    if (!M || !('serviceWorker' in navigator)) return false;
    const within = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(false), ms))]);
    try {
      const sw = M.setupWorker(M.http.all('/api/*', ({ request }) => handle(request)));
      const started = await within(
        sw.start({ serviceWorker: { url: new URL('../mockServiceWorker.js', HERE).pathname }, quiet: true, onUnhandledRequest: 'bypass' }).then(() => true),
        5000
      );
      if (!started) return false;
      // 처음 열 때는 등록 직후 이 페이지를 넘겨받기까지 잠깐 걸린다
      if (!navigator.serviceWorker.controller) {
        await within(new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', () => r(true), { once: true })), 1500);
      }
      return !!navigator.serviceWorker.controller;
    } catch (e) {
      return false;
    }
  }

  // ── /api/* 만 가로챔 (나머지는 그대로)
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return realFetch(input, init);
    const { call, viaSW } = await ready;
    // Service Worker 가 있으면 진짜로 보낸다 (Network 탭에 찍힘), 없으면 화면 안에서 바로
    if (viaSW) {
      try {
        const res = await realFetch(input, init);
        // 브라우저가 Service Worker 를 멈췄다 다시 띄우면 이 페이지를 잊어 요청이 진짜 서버(GitHub Pages → 404 HTML)로 감
        // (worker.js 의 응답은 오류도 JSON 이라, JSON 이 아닌 404 는 진짜 서버에서 온 것)
        if (!(res.status === 404 && !/json/.test(res.headers.get('content-type') || ''))) return res;
      } catch (e) {
        if (e && e.name === 'AbortError') throw e;
      }
      // → 다시 알려 두고(MSW 워커의 MOCK_ACTIVATE) 이번 요청만 화면 안에서 응답
      navigator.serviceWorker.controller?.postMessage('MOCK_ACTIVATE');
    }
    return call(url.pathname + url.search, init);
  };

  // ── 새 탭으로 열었을 때만: 왼쪽 아래 DEMO · 처음으로 (포트폴리오 미리보기 창 안에서는 숨김)
  let top = false;
  try { top = window.self === window.top; } catch (e) {}
  if (!top) return;
  const reset = async () => {
    if (!confirm('이 브라우저에 저장된 체험 데이터(팀 · 일정 · 모임)를 지우고 처음 상태로 되돌릴까요?')) return;
    PAGE_KEYS.forEach((k) => ls.set(k, null));
    try { Object.keys(localStorage).filter((k) => k.startsWith('my_filter_')).forEach((k) => localStorage.removeItem(k)); } catch (e) {}
    ls.set(SEEDED, null);
    await new Promise((done) => { const r = indexedDB.deleteDatabase(IDB); r.onsuccess = r.onerror = r.onblocked = done; });
    location.reload();
  };
  addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = '체험 데이터를 지우고 처음 상태로';
    b.innerHTML = '<b style="color:#a99bff;letter-spacing:.04em">DEMO</b> 처음으로';
    b.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483000;display:inline-flex;gap:6px;align-items:center;'
      + 'padding:7px 13px;border-radius:999px;border:1px solid rgba(255,255,255,.14);background:rgba(28,26,40,.92);color:#eceaf6;'
      + 'font:600 12px/1 "Pretendard Variable",system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.35)';
    b.onclick = () => void reset();
    document.body.appendChild(b);
  });
})();
