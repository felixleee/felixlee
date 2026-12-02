import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type SyntheticEvent } from 'react';
import { useLocation } from 'react-router-dom';
import type { Project } from '../data/projects';
import { asset } from '../lib/util';

/** PC 화면으로 볼 때의 창 크기 — 1280 화면 + 세로 스크롤바 자리 (가로 스크롤바가 생기지 않게) */
const PC_W = 1300;
const PC_H = 812;
/** 휴대폰 틀 (화면 366 × 736 + 테두리 12) */
const PHONE_W = 390;
const PHONE_H = 760;

/**
 * 상세 페이지 맨 위 미리보기
 * - 체험 화면이 있으면: 브라우저 모양 창 안에서 바로 눌러 보기 (PC · 모바일 전환)
 * - 메인 전체 캡처가 있으면: 창 안에서 끝까지 천천히 내려가는 자동 스크롤
 * - 둘 다 없으면: 대표 사진
 */
export default function ProjectPreview({ project }: { project: Project }) {
	if (project.demo) return <DemoFrame project={project} />;
	if (project.fullShot) return <ScrollShot project={project} />;
	return (
		<div className="detail-hero" data-reveal>
			<img src={asset(project.thumb)} alt={`${project.title} 화면`} width={1600} height={1000} />
		</div>
	);
}

function Bar({ label, children }: { label: string; children?: ReactNode }) {
	return (
		<div className="pv-bar">
			<span className="pv-dots" aria-hidden="true">
				<i />
				<i />
				<i />
			</span>
			<span className="pv-addr">{label}</span>
			{children}
		</div>
	);
}

/** 체험 화면을 창 안에 — 누르기 전엔 썸네일만 (페이지가 무거워지지 않게), 누르면(또는 카드의 Try it 으로 들어오면) 그 자리에서 열림 */
function DemoFrame({ project }: { project: Project }) {
	const { state } = useLocation();
	const stageRef = useRef<HTMLDivElement>(null);
	const [started, setStarted] = useState(false);
	const [dev, setDev] = useState<'pc' | 'mo'>(project.demoView ?? 'pc');
	const [w, setW] = useState(0);

	useEffect(() => {
		if ((state as { try?: boolean } | null)?.try) setStarted(true); // 카드의 'Try it' 으로 들어오면 바로 켬
		if (window.innerWidth < 760) setDev('mo'); // 휴대폰으로 보면 처음부터 모바일 화면
		const el = stageRef.current;
		if (!el) return;
		const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
		ro.observe(el);
		return () => ro.disconnect();
	}, []);

	const src = asset(project.demo!);
	const narrow = w > 0 && w < PHONE_W + 40; // 휴대폰 틀이 안 들어가면 틀 없이 꽉 채움
	const scale = w ? w / PC_W : 1;
	const height = !w ? undefined : dev === 'pc' ? Math.round(PC_H * scale) : narrow ? 640 : PHONE_H + 48;
	const title = `${project.title} 체험 화면`;
	// 체험 화면 쪽 슬라이더 등이 몇 px 넘쳐 창 안에 가로 스크롤바가 생기지 않게 (같은 사이트라 접근 가능)
	const hideOverflowX = (e: SyntheticEvent<HTMLIFrameElement>) => {
		try {
			e.currentTarget.contentDocument!.documentElement.style.overflowX = 'hidden';
		} catch {
			/* 다른 주소면 그냥 둠 */
		}
	};

	return (
		<div className="pv" data-reveal>
			<Bar label={`${project.title} · 가상 데이터`}>
				<span className="pv-seg" role="group" aria-label="화면 크기">
					<button type="button" aria-pressed={dev === 'pc'} onClick={() => setDev('pc')}>
						PC
					</button>
					<button type="button" aria-pressed={dev === 'mo'} onClick={() => setDev('mo')}>
						모바일
					</button>
				</span>
				<a className="pv-open" href={src} target="_blank" rel="noopener" title="가상 데이터로 만든 체험 화면을 새 탭에서 엽니다">
					Playground ↗
				</a>
			</Bar>
			<div ref={stageRef} className={`pv-stage is-${dev}`} style={{ height }}>
				{!started ? (
					<button type="button" className="pv-poster" onClick={() => setStarted(true)}>
						<img src={asset(project.thumb)} alt="" width={1600} height={1000} />
						<span>▶ Try it</span>
					</button>
				) : dev === 'pc' ? (
					<iframe key="pc" src={src} title={title} onLoad={hideOverflowX} style={{ width: PC_W, height: PC_H, transform: `scale(${scale})` }} />
				) : narrow ? (
					<iframe key="mo" src={src} title={title} onLoad={hideOverflowX} className="pv-full" />
				) : (
					<div className="pv-phone">
						<iframe key="mo" src={src} title={title} onLoad={hideOverflowX} />
					</div>
				)}
			</div>
		</div>
	);
}

/** 메인 전체 캡처를 창 안에서 끝까지 천천히 — 마우스를 올리거나(터치는 눌러서) 내려감 */
function ScrollShot({ project }: { project: Project }) {
	const stageRef = useRef<HTMLDivElement>(null);
	const imgRef = useRef<HTMLImageElement>(null);
	const [dist, setDist] = useState(0);
	const [play, setPlay] = useState(false);

	useEffect(() => {
		const stage = stageRef.current;
		const img = imgRef.current;
		if (!stage || !img) return;
		const measure = () => setDist(Math.max(0, img.clientHeight - stage.clientHeight));
		if (img.complete) measure();
		img.addEventListener('load', measure);
		const ro = new ResizeObserver(measure);
		ro.observe(stage);
		return () => {
			img.removeEventListener('load', measure);
			ro.disconnect();
		};
	}, []);

	// 1초에 450px — 긴 페이지는 그만큼 오래 내려감
	const style = { '--dist': `-${dist}px`, '--dur': `${Math.max(3, dist / 450).toFixed(1)}s` } as CSSProperties;

	return (
		<div className="pv" data-reveal>
			<Bar label={`${project.title} · 메인 화면 전체`} />
			<div ref={stageRef} className={`sc${play ? ' is-play' : ''}`} style={style}>
				<button type="button" className="sc-toggle" aria-pressed={play} aria-label={`${project.title} 메인 화면 전체를 끝까지 보기`} onClick={() => setPlay((p) => !p)} />
				<img ref={imgRef} src={asset(project.fullShot!)} alt="" loading="lazy" />
				<span className="sc-bar" aria-hidden="true">
					<i />
				</span>
				<span className="sc-hint" aria-hidden="true">
					<span className="on-hover">마우스를 올리면 끝까지 내려갑니다</span>
					<span className="on-touch">눌러서 끝까지 보기</span>
				</span>
			</div>
		</div>
	);
}
