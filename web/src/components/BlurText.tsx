import type { CSSProperties } from 'react';

type Props = {
	as?: 'h1' | 'h2';
	text: string;
	/** char = 한 글자씩 (짧은 영문 제목), word = 한 단어씩 (한글 문장) */
	by?: 'char' | 'word';
	id?: string;
};

/**
 * 흐릿한 글자가 또렷해지는 제목 — 화면에 들어오면 글자(단어)마다 시차를 두고 또렷해진다.
 * 재생은 useScrollReveal 이 맡는다 (data-reveal="blur" → .bt 마다 애니메이션).
 * 처음 열 때 이미 보이는 제목은 그대로 둔다. 제목 이름은 aria-label 로, 나눈 조각은 화면 읽기에서 숨김.
 */
export default function BlurText({ as: Tag = 'h2', text, by = 'word', id }: Props) {
	const parts = by === 'char' ? [...text] : text.split(/(\s+)/);
	let n = 0;
	return (
		<Tag id={id} className="blur-text" aria-label={text} data-reveal="blur">
			{parts.map((p, k) =>
				/^\s+$/.test(p) ? (
					p
				) : (
					<span key={k} className="bt" aria-hidden="true" style={{ '--i': n++ } as CSSProperties}>
						{p}
					</span>
				)
			)}
		</Tag>
	);
}
