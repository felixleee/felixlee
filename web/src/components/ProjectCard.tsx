import { Link } from 'react-router-dom';
import { metaLine, type Project } from '../data/projects';
import { asset } from '../lib/util';
import { IconDown, IconExternal, IconPlay } from './Icons';

/**
 * 카드 · 상세 맨 위 버튼
 * - Live: 직접 운영하는 실제 서비스 (새 탭)
 * - 가상 데이터 체험 화면: 카드에선 'Try it' → 상세 맨 위 미리보기 창에서 바로 켜짐,
 *   상세에선 'Playground' → 체험 화면만 새 탭으로 (실제 사이트가 아니라 Live 와 구분)
 * - 내려받기(.exe)
 */
export function ProjectLinks({ project, withDetail = false }: { project: Project; withDetail?: boolean }) {
	if (!withDetail && !project.live && !project.demo && !project.download) return null; // 상세 페이지에 보여 줄 버튼이 없으면 빈 줄도 만들지 않음
	return (
		<div className="links">
			{withDetail && (
				<Link className="more" to={`/projects/${project.slug}`}>
					자세히
				</Link>
			)}
			{project.live && (
				<a href={project.live} target="_blank" rel="noopener">
					Live <IconExternal />
				</a>
			)}
			{project.demo &&
				(withDetail ? (
					<Link className="is-demo" to={`/projects/${project.slug}`} state={{ try: true }}>
						Try it <IconPlay />
					</Link>
				) : (
					<a className="is-demo" href={asset(project.demo)} target="_blank" rel="noopener" title="가상 데이터로 만든 체험 화면을 새 탭에서 엽니다">
						Playground <IconExternal />
					</a>
				))}
			{project.download && (
				<a href={project.download} rel="noopener" title="Windows 용 실행 파일(.exe)을 내려받습니다">
					내려받기 <IconDown />
				</a>
			)}
		</div>
	);
}

export default function ProjectCard({ project }: { project: Project }) {
	const to = `/projects/${project.slug}`;
	return (
		<article className="card" data-reveal>
			<Link className="thumb" to={to} tabIndex={-1} aria-hidden="true">
				<img src={asset(project.thumb)} alt="" loading="lazy" width={800} height={500} />
			</Link>
			<div className="card-body">
				<div className="card-head">
					<h3>
						<Link to={to}>{project.title}</Link>
					</h3>
					<span className="year">{project.date}</span>
				</div>
				<p className="meta">{metaLine(project)}</p>
				<p className="point">{project.point}</p>
				<ul className="tags" aria-label="맡은 역할">
					{project.roles.map((r) => (
						<li key={r}>{r}</li>
					))}
				</ul>
				<ProjectLinks project={project} withDetail />
			</div>
		</article>
	);
}
