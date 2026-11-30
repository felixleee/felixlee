import type { CSSProperties } from 'react';

/**
 * 버튼 글자 롤링 — 마우스를 올리면 글자가 한 글자씩 위로 올라가고 아래에서 같은 글자가 올라온다.
 * 글자마다 나눈 쪽은 화면 읽기 프로그램에서 숨기고, 원래 글자를 따로 둔다. (CSS: .roll)
 */
export default function RollText({ text }: { text: string }) {
	return (
		<>
			<span className="sr-only">{text}</span>
			<span className="roll" aria-hidden="true">
				{[...text].map((ch, i) => (
					<span key={i} style={{ '--i': i } as CSSProperties}>
						{ch}
					</span>
				))}
			</span>
		</>
	);
}
