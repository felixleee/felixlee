import { Link, useParams } from 'react-router-dom';
import BlurText from '../components/BlurText';
import { IconLeft, IconRight } from '../components/Icons';
import { ProjectLinks } from '../components/ProjectCard';
import ProjectPreview from '../components/ProjectPreview';
import RollText from '../components/RollText';
import SectionRail, { type RailItem } from '../components/SectionRail';
import { findProject, formatLabel, projects } from '../data/projects';
import { useTitle } from '../lib/hooks';
import { homeSpot } from '../lib/scroll';
import { asset } from '../lib/util';
import NotFound from './NotFound';

export default function ProjectDetail() {
	const { slug } = useParams();
	const project = findProject(slug);
	useTitle(project ? project.title : null); // 없는 프로젝트면 NotFound 가 제목을 정함
	if (!project) return <NotFound />;

	const i = projects.indexOf(project);
	const newer = projects[i - 1];
	const older = projects[i + 1];
	const cs = project.caseStudy;

	/** 왼쪽 세로 구간 표시 — 이 프로젝트에 있는 구간만 */
	const rail: RailItem[] = [
		{ id: 'overview', label: '개요' },
		{ id: 'sec-intro', label: '소개' },
		...(cs
			? [
					...(cs.background?.length ? [{ id: 'sec-bg', label: '배경' }] : []),
					...(cs.did?.length ? [{ id: 'sec-did', label: '내가 한 일' }] : []),
					...(cs.flow ? [{ id: 'sec-flow', label: cs.flow.title ?? '직접 해 보기' }] : []),
					...(cs.shots && cs.shots.length > 0 ? [{ id: 'sec-shots', label: '화면' }] : [])
				]
			: [])
	];

	return (
		// key: 다른 프로젝트로 넘어가면 새로 그려서 제목 · 등장 효과가 다시 재생되게
		<article className="detail" key={project.slug}>
			<div className="wrap">
				{/* 첫 화면에서 들어왔으면 보던 자리(같은 필터)로, 상세로 바로 들어왔으면 Projects 맨 위로 (Layout 의 ScrollManager) */}
				<Link className="back" to={{ pathname: '/', search: homeSpot.search, hash: '#projects' }} state={{ restore: true }}>
					<IconLeft /> 모든 프로젝트
				</Link>

				<header className="detail-head" id="overview" data-reveal>
					<p className="eyebrow">
						{project.date} · {project.format}
						{project.stack ? ` · ${project.stack}` : ''}
					</p>
					<BlurText as="h1" text={project.title} />
					<p className="lead">{project.point}</p>
					<ProjectLinks project={project} />
				</header>

				<ProjectPreview project={project} />

				<dl className="facts">
					<div data-reveal>
						<dt>시기</dt>
						<dd>{project.date}</dd>
					</div>
					<div data-reveal>
						<dt>분야</dt>
						<dd>{project.category}</dd>
					</div>
					<div data-reveal>
						<dt>형태</dt>
						<dd>{formatLabel(project)}</dd>
					</div>
					<div data-reveal>
						<dt>맡은 역할</dt>
						<dd>
							<ul className="tags">
								{project.roles.map((r) => (
									<li key={r}>{r}</li>
								))}
							</ul>
						</dd>
					</div>
				</dl>

				<section className="detail-section" aria-labelledby="sec-intro" data-reveal>
					<BlurText id="sec-intro" text="프로젝트 소개" />
					<p>{project.description}</p>
				</section>

				{cs && (
					<>
						{/* 체험 흐름만 있는 프로젝트(배경 · 내가 한 일 없음)는 그 섹션을 건너뜀 */}
						{cs.background?.length ? (
							<section className="detail-section" aria-labelledby="sec-bg" data-reveal>
								<BlurText id="sec-bg" text="배경" />
								{cs.background.map((t) => (
									<p key={t}>{t}</p>
								))}
							</section>
						) : null}
						{cs.did?.length ? (
							<section className="detail-section" aria-labelledby="sec-did" data-reveal>
								<BlurText id="sec-did" text="내가 한 일" />
								<ul className="bullets">
									{cs.did.map((t) => (
										<li key={t}>{t}</li>
									))}
								</ul>
							</section>
						) : null}
						{cs.flow && (
							<section className="detail-section" aria-labelledby="sec-flow" data-reveal>
								<BlurText id="sec-flow" text={cs.flow.title ?? '직접 해 보기'} />
								<ol className="steps">
									{cs.flow.steps.map((t) => (
										<li key={t}>{t}</li>
									))}
								</ol>
								{cs.flow.links && cs.flow.links.length > 0 && (
									<div className="hero-actions">
										{cs.flow.links.map((l, n) => (
											// 실행 파일은 새 탭 없이 바로 내려받기
											<a key={l.href} className={`btn${n === 0 ? ' btn-accent' : ''}`} href={asset(l.href)} target={/\.exe$/i.test(l.href) ? undefined : '_blank'} rel="noopener">
												<RollText text={l.label} />
											</a>
										))}
									</div>
								)}
								{cs.flow.note && <p className="note">{cs.flow.note}</p>}
							</section>
						)}
						{cs.shots && cs.shots.length > 0 && (
							<section className="detail-section" aria-labelledby="sec-shots">
								<BlurText id="sec-shots" text="화면" />
								<div className="shots">
									{cs.shots.map((s) => (
										<figure key={s.src} data-reveal>
											<img src={asset(s.src)} alt={s.caption} loading="lazy" width={1050} height={675} />
											<figcaption>{s.caption}</figcaption>
										</figure>
									))}
								</div>
							</section>
						)}
					</>
				)}

				<nav className="pager" aria-label="다른 프로젝트">
					{newer ? (
						<Link to={`/projects/${newer.slug}`} className="prev" data-reveal>
							<span className="k">
								<IconLeft /> 최근 프로젝트
							</span>
							<span className="v">{newer.title}</span>
						</Link>
					) : (
						<span />
					)}
					{older ? (
						<Link to={`/projects/${older.slug}`} className="next" data-reveal>
							<span className="k">
								이전 프로젝트 <IconRight />
							</span>
							<span className="v">{older.title}</span>
						</Link>
					) : (
						<span />
					)}
				</nav>
			</div>
			<SectionRail items={rail} />
		</article>
	);
}
