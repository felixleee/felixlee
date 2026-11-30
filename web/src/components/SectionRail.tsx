import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

export type RailItem = { id: string; label: string };

/**
 * 왼쪽 세로 구간 표시 — 지금 보는 구간의 줄이 길고 진해진다. 마우스를 올리면 구간 이름이 보이고, 누르면 그 구간으로.
 * 제목이 화면 위쪽(높이의 40%, 최대 220px)을 지난 마지막 구간을 켜고, 맨 아래에 닿으면 마지막 구간을 켠다.
 * 구간 표시 · 메뉴 · 버튼으로 이동했으면, 페이지 끝이라 제목이 위까지 못 올라가도 그 구간을 켜 두고
 * 사용자가 직접 스크롤(휠 · 터치 · 키)하면 다시 위치로 계산한다. 넓은 화면에서만 보임 (CSS: .rail)
 */
export default function SectionRail({ items }: { items: RailItem[] }) {
	const [on, setOn] = useState(items[0]?.id);
	const pinned = useRef<string | null>(null);
	const ids = items.map((it) => it.id).join(' ');
	const { hash, key } = useLocation();

	const pin = (id: string) => {
		pinned.current = id;
		setOn(id);
	};

	// 주소의 #구간 으로 이동했을 때 (헤더 메뉴 · 처음 열 때 등). key: 같은 #구간 을 다시 눌러도 다시 켬
	useEffect(() => {
		const id = decodeURIComponent(hash.slice(1));
		if (id && ids.split(' ').includes(id)) pin(id);
	}, [hash, key, ids]);

	useEffect(() => {
		const list = ids.split(' ');
		let raf = 0;
		const update = () => {
			raf = 0;
			if (pinned.current) return setOn(pinned.current);
			const line = Math.min(window.innerHeight * 0.4, 220);
			let cur = list[0];
			for (const id of list) {
				const el = document.getElementById(id);
				if (el && el.getBoundingClientRect().top <= line) cur = id;
			}
			if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = list[list.length - 1];
			setOn(cur);
		};
		const onScroll = () => {
			if (!raf) raf = requestAnimationFrame(update);
		};
		const release = () => {
			if (!pinned.current) return;
			pinned.current = null;
			onScroll();
		};
		update();
		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);
		const inputs = ['wheel', 'touchstart', 'keydown'] as const;
		inputs.forEach((t) => window.addEventListener(t, release, { passive: true }));
		return () => {
			cancelAnimationFrame(raf);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
			inputs.forEach((t) => window.removeEventListener(t, release));
		};
	}, [ids]);

	if (items.length < 3) return null; // 구간이 셋보다 적으면 표시할 의미가 적음
	return (
		<nav className="rail" aria-label="이 페이지의 구간">
			<ul>
				{items.map((it) => (
					<li key={it.id}>
						<a
							href={`#${it.id}`}
							className={on === it.id ? 'is-on' : undefined}
							aria-current={on === it.id ? 'location' : undefined}
							onClick={() => pin(it.id)}
						>
							<span className="rail-bar" />
							<span className="rail-txt">{it.label}</span>
						</a>
					</li>
				))}
			</ul>
		</nav>
	);
}
