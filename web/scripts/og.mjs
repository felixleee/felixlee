// 링크 공유 썸네일(og:image, 1200×630) 만들기 — 메인 1장 + 프로젝트마다 1장 → public/og/*.jpg
// 함께 favicon.svg 를 PNG 로(public/favicon-32.png · apple-touch-icon.png)
//   npm run og            (모두 다시)
//   npm run og -- moyeo   (몇 개만: 슬러그 · 'home' · 'icons')
// 헤드리스 Edge(없으면 Chrome)로 카드 HTML 을 찍는다. 빌드에는 들어가지 않으니 카드 · 프로젝트를 바꾸면 한 번 돌려서 커밋할 것.
// 카드 글꼴(Pretendard)은 CDN 에서 받으므로 인터넷이 필요하다.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { projects } from '../src/data/projects.ts';
import { profile } from '../src/data/profile.ts';

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(webDir, '..');
const outDir = path.join(webDir, 'public/og');
const W = 1200;
const H = 630;
const SITE = 'felixleee.github.io/felixlee';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fileUrl = (p) => pathToFileURL(path.join(repo, p)).href;
const mark = fs.readFileSync(path.join(webDir, 'public/favicon.svg'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');

const CSS = `
*{box-sizing:border-box;margin:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{background:#161412;color:#f3eee6;font-family:'Pretendard Variable',Pretendard,system-ui,sans-serif;letter-spacing:-0.02em;position:relative}
body::before{content:'';position:absolute;inset:0;background:radial-gradient(640px 420px at 88% 8%,rgba(255,233,138,.16),transparent 70%)}
.brand{position:absolute;left:72px;top:60px;display:flex;align-items:center;gap:14px;font-weight:800;font-size:28px;letter-spacing:-0.03em}
.brand svg{width:44px;height:44px}
.foot{position:absolute;left:72px;right:72px;bottom:56px;display:flex;justify-content:space-between;align-items:center;font-size:22px;color:#a59d92}
.foot b{color:#ffe98a;font-weight:700}
.em{background:linear-gradient(transparent 58%,rgba(255,233,138,.45) 58%,rgba(255,233,138,.45) 92%,transparent 92%)}
.shot{border-radius:18px;border:1px solid #332e29;box-shadow:0 30px 70px rgba(0,0,0,.5);background:#211e1b;display:block;object-fit:cover;object-position:top}
`;

function homeHtml() {
	const demos = projects.filter((p) => p.demo).slice(0, 3);
	return `
<div class="brand">${mark}<span>jaeyoun.lee</span></div>
<div style="position:absolute;left:72px;top:150px;width:620px">
	<div style="font-size:24px;color:#ffe98a;font-weight:600;margin-bottom:22px">${esc(profile.roleLine.split(' · ').slice(0, 2).join(' · '))}</div>
	<div style="font-size:62px;line-height:1.2;font-weight:800;white-space:nowrap">${profile.headline.map(esc).join('<br>')}<br><span class="em">${esc(profile.headlineEm)}</span></div>
</div>
${demos
	.map(
		(p, i) =>
			`<img class="shot" src="${fileUrl(p.thumb)}" style="position:absolute;width:420px;height:262px;left:${720 + i * 30}px;top:${64 + i * 82}px;transform:rotate(${(i - 1) * 2.5}deg)">`
	)
	.join('')}
<div class="foot"><span>${esc(profile.nameKo)} 포트폴리오 · 프로젝트 <b>${projects.length}</b>개 · Try it <b>${projects.filter((p) => p.demo).length}</b>개</span><span>${SITE}</span></div>`;
}

function projectHtml(p) {
	const size = p.title.length > 14 ? 50 : p.title.length > 9 ? 60 : 70;
	const meta = [p.date, p.format, p.demo ? 'Try it' : '', p.live ? 'Live' : ''].filter(Boolean);
	return `
<div class="brand">${mark}<span>jaeyoun.lee</span></div>
<div style="position:absolute;left:72px;top:160px;width:500px">
	<div style="font-size:22px;color:#ffe98a;font-weight:600;margin-bottom:16px">${esc(p.category)}</div>
	<div style="font-size:${size}px;line-height:1.12;font-weight:800;margin-bottom:24px;word-break:keep-all">${esc(p.title)}</div>
	<div style="font-size:23px;line-height:1.55;color:#cfc7bb;word-break:keep-all;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden">${esc(p.point)}</div>
</div>
<img class="shot" src="${fileUrl(p.thumb)}" style="position:absolute;width:560px;height:350px;left:610px;top:140px">
<div class="foot"><span>${meta.map((m) => `<b style="display:inline-block;margin-right:10px;padding:6px 14px;border-radius:999px;background:rgba(255,233,138,.13);font-size:19px">${esc(m)}</b>`).join('')}</span><span>${SITE}</span></div>`;
}

const page = (body) => `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>${CSS}</style></head><body>${body}</body></html>`;

// ── 찍을 목록
const only = process.argv.slice(2);
const jobs = [{ name: 'home', html: page(homeHtml()) }, ...projects.map((p) => ({ name: p.slug, html: page(projectHtml(p)) }))].filter(
	(j) => !only.length || only.includes(j.name)
);
if (!jobs.length && !only.includes('icons')) throw new Error('찍을 것이 없습니다: ' + only.join(', '));

// ── 헤드리스 브라우저 (CDP)
const exe = [
	'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
	'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
	'C:/Program Files/Google/Chrome/Application/chrome.exe',
	'/usr/bin/google-chrome',
	'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].find((p) => fs.existsSync(p));
if (!exe) throw new Error('Edge · Chrome 을 찾지 못했습니다');
const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
const proc = spawn(exe, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profileDir}`, '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });

const portFile = path.join(profileDir, 'DevToolsActivePort');
for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await new Promise((r) => setTimeout(r, 100));
const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0;
const waiting = new Map();
ws.addEventListener('message', (e) => {
	const m = JSON.parse(e.data);
	if (m.id && waiting.has(m.id)) {
		const { resolve, reject } = waiting.get(m.id);
		waiting.delete(m.id);
		m.error ? reject(new Error(m.error.message)) : resolve(m.result);
	}
});
const send = (method, params = {}) =>
	new Promise((resolve, reject) => {
		const id = ++seq;
		waiting.set(id, { resolve, reject });
		ws.send(JSON.stringify({ id, method, params }));
	});

try {
	await send('Page.enable');
	const tmp = path.join(profileDir, 'card.html');
	// favicon.svg → PNG (구형 브라우저용 32px, iOS 홈 화면 180px — iOS 는 모서리를 스스로 둥글리니 네모로)
	if (!only.length || only.includes('icons')) {
		for (const [file, size, square] of [['favicon-32.png', 32, false], ['apple-touch-icon.png', 180, true]]) {
			const svg = square ? mark.replace(/ rx="[\d.]+"/, '') : mark;
			fs.writeFileSync(tmp, `<!doctype html><style>*{margin:0}html,body{width:${size}px;height:${size}px;overflow:hidden;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
			await send('Emulation.setDeviceMetricsOverride', { width: size, height: size, deviceScaleFactor: 1, mobile: false });
			await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
			await send('Page.navigate', { url: pathToFileURL(tmp).href });
			await new Promise((r) => setTimeout(r, 300));
			const { data } = await send('Page.captureScreenshot', { format: 'png' });
			fs.writeFileSync(path.join(webDir, 'public', file), Buffer.from(data, 'base64'));
			console.log(file);
		}
		await send('Emulation.setDefaultBackgroundColorOverride', {});
	}
	await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
	fs.mkdirSync(outDir, { recursive: true });
	for (const job of jobs) {
		fs.writeFileSync(tmp, job.html);
		await send('Page.navigate', { url: pathToFileURL(tmp).href });
		// 글꼴 · 이미지가 다 들어올 때까지
		await send('Runtime.evaluate', {
			expression: `new Promise(r => { const go = () => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.complete ? 0 : new Promise(d => { i.onload = i.onerror = d; }))]).then(() => setTimeout(r, 150)); document.readyState === 'complete' ? go() : addEventListener('load', go); })`,
			awaitPromise: true
		});
		const { result } = await send('Runtime.evaluate', { expression: `[...document.images].filter(i => !i.naturalWidth).map(i => i.src).join(', ')`, returnByValue: true });
		if (result.value) console.warn(`  ${job.name}: 못 불러온 이미지 ${result.value}`);
		const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
		fs.writeFileSync(path.join(outDir, `${job.name}.jpg`), Buffer.from(data, 'base64'));
		console.log(`og/${job.name}.jpg`);
	}
} finally {
	ws.close();
	proc.kill();
	// Edge 가 늦게 닫히면 임시 프로필을 못 지움 — 몇 번 더 시도하고, 그래도 안 되면 그냥 둠(OS 임시 폴더)
	setTimeout(() => {
		try {
			fs.rmSync(profileDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
		} catch {}
	}, 500);
}
