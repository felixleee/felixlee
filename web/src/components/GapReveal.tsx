import { memo, useEffect, useRef, type CSSProperties } from 'react';
import { profile } from '../data/profile';
import { projects } from '../data/projects';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** p 가 a~b 사이에서 0→1 */
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a), 0, 1);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
/** 글자 폭 어림 (한글 한 자 ≈ 1em, 띄어쓰기 ≈ 0.3em) — 긴 단어는 휴대폰에서 글자를 줄여 화면 안에 둠 */
const ems = (s: string) => [...s].reduce((n, ch) => n + (ch === ' ' ? 0.3 : 1), 0);
/** '#3b302e' → [59, 48, 46] */
const rgb = (hex: string) => {
	const m = hex.trim().match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
	return m ? m.slice(1).map((h) => parseInt(h, 16)) : null;
};

/**
 * 첫 화면과 Projects 사이 구간 (토스 '온오프라인 경계 없이' 참고)
 * 화면에 붙어 있는 동안 스크롤한 만큼만 움직임 — 거꾸로 올리면 되돌아감
 * 1) 두 단어 사이에서 세로로 긴 버터색 상자가 자라며 단어를 밀어냄
 * 2) 상자가 화면 끝까지 펼쳐지고, 밀려난 단어는 흐려지며 사라지고, 상자 안에 문구가 떠오름
 * 3) 버터색이 천천히 페이지 바탕색으로 돌아가고, 그 아래에서 Projects 가 이어서 올라옴
 * 움직임 줄이기 설정이면 문구만 바로 (CSS)
 */
function GapReveal() {
	const ref = useRef<HTMLElement>(null);
	const g = profile.gap;
	const sub = g.sub.replace('{n}', String(projects.length));

	useEffect(() => {
		const sec = ref.current;
		const stage = sec?.firstElementChild as HTMLElement | null;
		if (!sec || !stage || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const header = document.querySelector<HTMLElement>('.site-header');
		const set = (k: string, v: string) => sec.style.setProperty(k, v);
		let raf = 0;

		const draw = () => {
			raf = 0;
			const r = sec.getBoundingClientRect();
			const vw = stage.clientWidth;
			const vh = stage.clientHeight;
			const p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
			const hh = header ? header.offsetHeight : 0;

			// 1단계 (스크롤 3~29%): 세로로 긴 상자가 자람
			const t1 = easeOut(seg(p, 0.03, 0.29));
			const w1 = clamp(vw * 0.09, 64, 160) * t1;
			const h1 = vh * (vw < 720 ? 0.5 : 0.6) * t1;
			// 2단계 (32~57%): 화면 끝까지 펼쳐짐 (모서리도 점점 각지게)
			const t2 = easeInOut(seg(p, 0.32, 0.57));
			const T = lerp(vh / 2 - h1 / 2, 0, t2);
			const B = lerp(vh / 2 + h1 / 2, vh, t2);
			const L = lerp(vw / 2 - w1 / 2, 0, t2);
			const R = lerp(vw / 2 + w1 / 2, vw, t2);
			const wt = seg(p, 0.36, 0.53); // 밀려난 단어가 흐려지는 정도
			const it = easeOut(seg(p, 0.43, 0.57)); // 상자 안 문구가 떠오르는 정도
			// 3단계 (60~92%): 버터색 → 페이지 바탕색. Projects 는 91%쯤부터 아래에서 올라오므로 그 전에 거의 끝나게
			const fade = easeInOut(seg(p, 0.6, 0.92));
			// 글자색은 바탕이 중간 밝기를 지날 때 빨리 바꿔, 바뀌는 동안에도 읽히게
			const inkT = easeInOut(seg(fade, 0.3, 0.6));

			set('--ct', `${T}px`);
			set('--cb', `${vh - B}px`);
			set('--cl', `${L}px`);
			set('--cr', `${vw - R}px`);
			set('--rad', `${Math.min((R - L) / 2, lerp(28, 0, t2))}px`);
			set('--gap', `${10 + (R - L) / 2 + 10 * t1}px`);
			set('--wb', `${8 * wt}px`);
			set('--wo', String(1 - wt));
			set('--io', String(it));
			set('--iy', `${20 * (1 - it)}px`);
			set('--hh', `${hh}px`);
			set('--fade', String(fade));
			set('--cue', String(1 - seg(p, 0, 0.06)));
			// 버터 위 브라운 → 페이지 글자색 (테마를 바꿔도 맞게 매번 읽음)
			const cs = getComputedStyle(sec);
			const from = rgb(cs.getPropertyValue('--gr-ink'));
			const to = rgb(cs.getPropertyValue('--fg'));
			if (from && to) set('--ink-now', `rgb(${from.map((v, i) => Math.round(lerp(v, to[i], inkT))).join(',')})`);
		};
		const req = () => {
			if (!raf) raf = requestAnimationFrame(draw);
		};

		draw(); // 주소에 #about 처럼 아래 구간으로 바로 들어와도 맞는 모습으로
		addEventListener('scroll', req, { passive: true });
		addEventListener('resize', req);
		// 테마를 바꾸면 글자색을 다시 맞춤
		const mo = new MutationObserver(req);
		mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
		return () => {
			cancelAnimationFrame(raf);
			removeEventListener('scroll', req);
			removeEventListener('resize', req);
			mo.disconnect();
		};
	}, []);

	return (
		<section ref={ref} className="gap-reveal" aria-label={g.title.join(' ')}>
			<div className="gr-stage" style={{ '--chars': Math.max(3, ems(g.left), ems(g.right)) } as CSSProperties}>
				<p className="gr-word gr-l" aria-hidden="true">
					{g.left}
				</p>
				<p className="gr-word gr-r" aria-hidden="true">
					{g.right}
				</p>
				{/* 아래로 내려 보라는 표시 — 상자가 자라기 시작하면 사라짐(--cue) */}
				<p className="gr-cue" aria-hidden="true">
					<span>스크롤해서 이어 보기</span>
					<i />
				</p>
				<div className="gr-box">
					<div className="gr-inner">
						<p className="gr-title">
							{g.title.map((line, i) => (
								<span key={line}>
									{i > 0 && <br />}
									{line}
								</span>
							))}
						</p>
						<p className="gr-sub">{sub}</p>
					</div>
				</div>
			</div>
		</section>
	);
}

// 프로젝트 필터를 바꿀 때 Home 이 다시 그려져도 이 구간은 그대로
export default memo(GapReveal);
