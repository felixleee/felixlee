import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import BlurText from '../components/BlurText';
import GapReveal from '../components/GapReveal';
import StackMarquee from '../components/StackMarquee';
import ProjectCard from '../components/ProjectCard';
import RollText from '../components/RollText';
import SectionRail from '../components/SectionRail';
import { IconBraces, IconChat, IconCode, IconCycle, IconDown, IconExternal, IconFile, IconLayout } from '../components/Icons';
import { profile } from '../data/profile';
import { countBy, FILTERS, projects, type FilterKey } from '../data/projects';
import { useInView, useTitle } from '../lib/hooks';
import { app, homeSpot } from '../lib/scroll';
import { asset, splitBold } from '../lib/util';

type Filter = FilterKey | 'all';
const isFilter = (v: string | null): v is Filter => !!v && FILTERS.some((f) => f.key === v);

const WORK_ICONS = { chat: IconChat, layout: IconLayout, code: IconCode, braces: IconBraces, cycle: IconCycle };

/** 왼쪽 세로 구간 표시 */
const HOME_RAIL = [
	{ id: 'intro', label: '소개' },
	{ id: 'projects', label: 'Projects' },
	{ id: 'about', label: 'About' },
	{ id: 'contact', label: 'Contact' }
];

/** 다섯 단계 불이 다 켜지고 담당 표시가 나타난 뒤(3.2초) 2초 더 있다가 끔 — portfolio.css 의 How I work 시간과 맞춤 */
const WORK_LIGHTS_OFF_MS = 5200;

/** How I work — 선이 지나갈 때마다 단계에 불이 켜지고, 다 켜진 뒤 함께 꺼지는 스테퍼 (화면에 들어올 때 한 번) */
function HowIWork() {
	const w = profile.howIWork;
	const { ref, inView } = useInView<HTMLDivElement>(0.35);
	const [on, setOn] = useState(false);
	const [done, setDone] = useState(false);
	useEffect(() => {
		if (!inView) return;
		// 첫 화면 인트로로 칸들이 자리 잡는 중이면, 다 놓인 뒤에 단계를 켬
		const t = window.setTimeout(() => setOn(true), document.documentElement.classList.contains('intro') ? 1000 : 0);
		return () => window.clearTimeout(t);
	}, [inView]);
	useEffect(() => {
		if (!on) return;
		const t = window.setTimeout(() => setDone(true), WORK_LIGHTS_OFF_MS);
		return () => window.clearTimeout(t);
	}, [on]);
	return (
		<div ref={ref} className={`tile tile-work${on ? ' is-in' : ''}${done ? ' is-done' : ''}`} data-reveal>
			<p className="tile-title" style={{ marginBottom: 0 }}>
				How I work
			</p>
			<p className="work-title">{w.title}</p>
			<ol className="work-steps" aria-label="일하는 순서">
				{w.steps.map((s, i) => {
					const Icon = WORK_ICONS[s.icon];
					return (
						<li key={s.title} style={{ '--i': i } as CSSProperties}>
							<span className="work-icon">
								<Icon />
							</span>
							<span className="work-num">{String(i + 1).padStart(2, '0')}</span>
							<strong className="work-name">{s.title}</strong>
							<span className="work-desc">{s.desc}</span>
						</li>
					);
				})}
			</ol>
			<div className="work-owner">
				<span>
					<b>{profile.handle}</b>
					{w.owner}
				</span>
			</div>
		</div>
	);
}

function Hero({ onShowDemos }: { onShowDemos: () => void }) {
	return (
		<section className="hero" id="intro" aria-labelledby="heroTitle">
			<div className="wrap">
				<div className="bento">
					<div className="tile tile-intro" data-reveal>
						<div>
							<p className="eyebrow">{profile.roleLine}</p>
							<h1 id="heroTitle">
								{profile.headline.map((l) => (
									<span key={l} className="h-line">
										{l}{' '}
									</span>
								))}
								<em className="h-line">{profile.headlineEm}</em>
							</h1>
							<p className="lead">{profile.lead}</p>
						</div>
						<div className="hero-actions">
							<a className="btn btn-accent" href="#projects">
								<RollText text="프로젝트 보기" />
								<IconDown />
							</a>
							<a className="btn" href={asset(profile.resume)} target="_blank" rel="noopener">
								<IconFile />
								<RollText text="Resume PDF" />
							</a>
						</div>
					</div>

					<a className="tile tile-stat is-accent" href="#projects" data-reveal>
						<span className="num">{projects.length}</span>
						<span className="label">projects · {profile.years}</span>
					</a>
					<button type="button" className="tile tile-stat" onClick={onShowDemos} aria-label="Try it 으로 눌러 볼 수 있는 프로젝트만 보기" data-reveal>
						<IconExternal className="go" />
						<span className="num">{countBy('demo')}</span>
						<span className="label">직접 눌러 보는 화면</span>
					</button>

					<div className="tile tile-stack" data-reveal>
						<p className="tile-title">What I do</p>
						<ul className="chips chips-role">
							{profile.whatIDo.map((s) => (
								<li key={s}>{s}</li>
							))}
						</ul>
						<p className="tile-title" style={{ marginTop: 20 }}>
							Stack
						</p>
						<ul className="chips">
							{profile.stack.map((s) => (
								<li key={s}>{s}</li>
							))}
						</ul>
						{/* 주력은 아닌 기술 — 칩 대신 작은 글 한 줄 */}
						<p className="familiar-line">
							<b>Familiar with</b>{' '}
							{profile.familiar.map((s, i) => (
								// 항목 안에서는 줄이 바뀌지 않게 (예: 'C# · .NET' 이 둘로 갈리지 않게)
								<span key={s}>
									{i > 0 && ' · '}
									<span className="nowrap">{s}</span>
								</span>
							))}
						</p>
					</div>

					<HowIWork />
				</div>
			</div>
		</section>
	);
}

function Projects({ filter, onChange }: { filter: Filter; onChange: (f: Filter) => void }) {
	const visible = useMemo(() => projects.filter((p) => filter === 'all' || p.tags.includes(filter)), [filter]);
	return (
		<section className="section" id="projects" aria-labelledby="projectsTitle">
			<div className="wrap">
				<div className="section-head" data-reveal>
					<div>
						<BlurText id="projectsTitle" text="Projects" by="char" />
						<p>Try it 은 가상 데이터로 목록·상세·예약 흐름을 직접 눌러 볼 수 있는 화면입니다.</p>
					</div>
					<div className="filters" role="group" aria-label="프로젝트 필터">
						{FILTERS.filter((f) => countBy(f.key) > 0).map((f) => (
							<button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => onChange(f.key)}>
								{f.label}
								<span className="count">{countBy(f.key)}</span>
							</button>
						))}
					</div>
				</div>
				{visible.length ? (
					<div className="grid">
						{visible.map((p) => (
							<ProjectCard key={p.slug} project={p} />
						))}
					</div>
				) : (
					<p className="empty is-on">이 조건에 맞는 프로젝트가 없습니다.</p>
				)}
			</div>
		</section>
	);
}

function About() {
	const c = profile.contact;
	return (
		<section className="section" id="about" aria-labelledby="aboutTitle">
			<div className="wrap">
				<div className="section-head" data-reveal>
					<BlurText id="aboutTitle" text="About" by="char" />
				</div>
				<div className="about">
					<div className="about-photo" data-reveal>
						<img src={asset(profile.photo)} alt={`${profile.nameKo} 사진`} loading="lazy" />
					</div>
					<div className="about-text" data-reveal>
						{profile.about.map((para) => (
							<p key={para.slice(0, 20)}>
								{splitBold(para).map(([t, b], i) => (b ? <strong key={i}>{t}</strong> : <span key={i}>{t}</span>))}
							</p>
						))}
						<div className="hero-actions" style={{ marginTop: 24 }}>
							<a className="btn btn-accent" href={asset(profile.resume)} target="_blank" rel="noopener">
								<IconFile />
								<RollText text="Resume PDF" />
							</a>
						</div>
					</div>
				</div>
				<div className="contact" id="contact">
					<a href={`tel:${c.tel}`} data-reveal>
						<span className="k">Phone</span>
						<span className="v">{c.phone}</span>
					</a>
					<a href={`mailto:${c.email}`} data-reveal>
						<span className="k">Email</span>
						<span className="v">{c.email}</span>
					</a>
					<div data-reveal>
						<span className="k">Location</span>
						<span className="v">{c.location}</span>
					</div>
				</div>
			</div>
		</section>
	);
}

/** 주소의 ?filter= — 없거나 모르는 값이면 전체 */
const readFilter = (): Filter => {
	const q = new URLSearchParams(window.location.search).get('filter');
	return isFilter(q) ? q : 'all';
};
const filterSearch = (f: Filter) => (f === 'all' ? '' : `?filter=${f}`);

export default function Home() {
	useTitle();
	// 처음 열 때(hydrate)는 미리 그린 HTML(전체)과 맞추려고 전체로 시작하고 마운트 후 적용,
	// 상세에서 돌아올 때처럼 그 뒤에 새로 그릴 때는 바로 주소대로 — 그래야 보던 자리로 정확히 돌아옴
	const [filter, setFilter] = useState<Filter>(() => (app.hydrated ? readFilter() : 'all'));

	useEffect(() => {
		const f = readFilter();
		setFilter(f);
		homeSpot.search = filterSearch(f);
	}, []);

	const change = (f: Filter) => {
		setFilter(f);
		homeSpot.search = filterSearch(f);
		const url = new URL(window.location.href);
		if (f === 'all') url.searchParams.delete('filter');
		else url.searchParams.set('filter', f);
		window.history.replaceState(window.history.state, '', url);
	};

	return (
		<>
			<Hero
				onShowDemos={() => {
					change('demo');
					document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
				}}
			/>
			<StackMarquee />
			<GapReveal />
			<Projects filter={filter} onChange={change} />
			<About />
			<SectionRail items={HOME_RAIL} />
		</>
	);
}
