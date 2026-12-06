import { profile } from '../data/profile';

/**
 * 첫 화면(How I work)과 '디자이너 | 개발자' 구간 사이 — 다루는 기술이 옆으로 천천히 흐르는 띠
 * 같은 줄을 두 번 이어 붙여 -50% 까지 옮기면 끊김 없이 돎. 움직임 줄이기 설정이면 멈춤 (CSS)
 */
export default function StackMarquee() {
	const items = [...profile.stack, ...profile.familiar];
	const row = (copy: boolean) => (
		<ul className="mq-row" aria-hidden={copy || undefined}>
			{items.map((s, i) => (
				<li key={s} className={i % 3 === 1 ? 'is-em' : undefined}>
					{s}
				</li>
			))}
		</ul>
	);
	return (
		<div className="mq" role="region" aria-label="다루는 기술">
			<div className="mq-track">
				{row(false)}
				{row(true)}
			</div>
		</div>
	);
}
