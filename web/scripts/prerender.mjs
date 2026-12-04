// 빌드 후 경로마다 정적 HTML 을 미리 만든다 (dist/client/<경로>/index.html, 404.html)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clientDir = path.join(webDir, 'dist/client');
const template = fs.readFileSync(path.join(clientDir, 'index.html'), 'utf8');
const { render, routes } = await import(pathToFileURL(path.join(webDir, 'dist/server/entry-server.js')).href);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** 사이트 주소 (끝 '/' 포함) — 공유 · 검색엔진용 절대 주소 */
const SITE = 'https://felixleee.github.io/felixlee/';

/** 경로별 공유 썸네일 — og/<슬러그>.jpg 가 있으면 그것, 없으면 메인 것 (npm run og 로 만듦) */
function ogImage(url) {
	const slug = url.match(/^\/projects\/([^/]+)/)?.[1];
	return slug && fs.existsSync(path.join(clientDir, 'og', `${slug}.jpg`)) ? `og/${slug}.jpg` : 'og/home.jpg';
}

function page(url) {
	const { html, head } = render(url);
	if (!template.includes('<!--app-html-->')) throw new Error('템플릿에 <!--app-html--> 이 없어요');
	const pageUrl = SITE + (url === '/' ? '' : url.slice(1) + '/');
	const meta = (attr, key, value) => [new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`), `$1${esc(value)}$2`];
	const swaps = [
		[/<title>[^<]*<\/title>/, `<title>${esc(head.title)}</title>`],
		meta('name', 'description', head.description),
		meta('property', 'og:title', head.title),
		meta('property', 'og:description', head.description),
		meta('property', 'og:image:alt', head.title),
		meta('property', 'og:image', SITE + ogImage(url)),
		meta('property', 'og:url', pageUrl),
		[/(<link rel="canonical" href=")[^"]*(")/, `$1${esc(pageUrl)}$2`]
	];
	let out = template.replace('<!--app-html-->', html);
	for (const [re, to] of swaps) {
		if (!re.test(out)) throw new Error('템플릿에 없는 태그: ' + re);
		out = out.replace(re, to);
	}
	// 404 는 검색엔진에 주소를 알리지 않음
	return url === '/404' ? out.replace(/\s*<link rel="canonical"[^>]*>/, '').replace(/\s*<meta property="og:url"[^>]*>/, '') : out;
}

let n = 0;
for (const url of routes) {
	const out = url === '/' ? path.join(clientDir, 'index.html') : path.join(clientDir, url.slice(1), 'index.html');
	fs.mkdirSync(path.dirname(out), { recursive: true });
	fs.writeFileSync(out, page(url));
	n++;
}
// GitHub Pages 는 없는 주소에 404.html 을 보여 준다
fs.writeFileSync(path.join(clientDir, '404.html'), page('/404'));
console.log(`prerender: ${n}개 경로 + 404.html`);
