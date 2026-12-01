import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { profile } from '../data/profile';
import { useScrolledPast, useScrollReveal, useTheme } from '../lib/hooks';
import { app, homeSpot } from '../lib/scroll';
import { IconMoon, IconSun, IconUp } from './Icons';
import RollText from './RollText';

/**
 * 주소가 바뀌면 스크롤 자리를 정한다.
 * - 뒤로 · 앞으로: 그 페이지에서 보던 자리 그대로
 * - 상세의 '모든 프로젝트'(state.restore): 첫 화면에서 보던 자리
 * - #해시: 같은 페이지 안이면 부드럽게, 다른 페이지에서 왔으면 그 자리에서 바로 시작
 *   (먼 길을 스크롤하며 내려가는 모습 없이 — 첫 화면 위쪽 구간을 다 지나가게 됨)
 * - 그 밖: 맨 위
 * 새 화면을 그리자마자(useLayoutEffect) 옮겨야 등장 효과가 바뀐 스크롤 위치로 화면 안 · 아래를 가른다
 */
function ScrollManager() {
	const { pathname, hash, key, state } = useLocation();
	const navType = useNavigationType();
	const prev = useRef<{ key: string; pathname: string } | null>(null);
	/** 기록 항목(key)마다 마지막 스크롤 위치 */
	const ys = useRef(new Map<string, number>());
	const keyRef = useRef(key);

	useEffect(() => {
		app.hydrated = true;
		window.history.scrollRestoration = 'manual'; // 브라우저가 따로 옮기지 않게 (여기서 직접 맞춤)
		const onScroll = () => ys.current.set(keyRef.current, window.scrollY);
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	}, []);

	useLayoutEffect(() => {
		const before = prev.current;
		if (before?.key === key) return; // 개발 모드(StrictMode)에서 한 번 더 돌 때
		prev.current = { key, pathname };
		keyRef.current = key;
		if (!before) return; // 처음 열 때는 브라우저에 맡김 (#해시 · 새로 고침)
		if (before.pathname === '/' && pathname !== '/') homeSpot.y = ys.current.get(before.key) ?? 0;

		const jump = (top: number) => window.scrollTo({ top, behavior: 'instant' });
		const saved = ys.current.get(key);
		if (navType === 'POP' && saved !== undefined) {
			jump(saved);
			return;
		}
		if ((state as { restore?: boolean } | null)?.restore && pathname === '/' && homeSpot.y >= 0) {
			jump(homeSpot.y);
			return;
		}
		const samePage = before.pathname === pathname;
		const el = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
		if (el) el.scrollIntoView({ behavior: samePage ? 'smooth' : 'instant', block: 'start' });
		else if (samePage) window.scrollTo({ top: 0, behavior: 'smooth' });
		else jump(0);
		// 주소가 바뀔 때마다(key) 한 번 — 나머지 값은 그때의 것을 읽음
	}, [key]);
	return null;
}

function Brand() {
	const [first, ...rest] = profile.handle.split('.');
	return (
		<Link className="brand" to="/" aria-label={`${profile.handle}, 첫 화면으로`}>
			{first}
			<span>.</span>
			{rest.join('.')}
		</Link>
	);
}

function Header() {
	const scrolled = useScrolledPast(4);
	const { theme, toggle } = useTheme();
	return (
		<header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
			<div className="wrap">
				<Brand />
				<nav className="nav" aria-label="주요 메뉴">
					<Link to={{ pathname: '/', hash: '#projects' }}>Projects</Link>
					<Link to={{ pathname: '/', hash: '#about' }}>About</Link>
					<Link className="contact-link" to={{ pathname: '/', hash: '#contact' }}>
						<RollText text="Contact" />
					</Link>
					<button type="button" className="theme-btn" onClick={toggle} aria-label="라이트/다크 테마 전환" aria-pressed={theme === 'light'}>
						<IconMoon className="i-moon" />
						<IconSun className="i-sun" />
					</button>
				</nav>
			</div>
		</header>
	);
}

function Footer() {
	return (
		<footer className="site-footer">
			<p>
				© <span suppressHydrationWarning>{new Date().getFullYear()}</span> {profile.nameEn}. Built with React · Vite · TypeScript.
			</p>
		</footer>
	);
}

function GoTop() {
	const on = useScrolledPast(600);
	return (
		<button
			type="button"
			className={`go-top${on ? ' is-on' : ''}`}
			aria-label="맨 위로"
			onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
		>
			<IconUp />
		</button>
	);
}

export default function Layout() {
	useScrollReveal();
	return (
		<>
			<ScrollManager />
			<Header />
			<main>
				<Outlet />
			</main>
			<Footer />
			<GoTop />
		</>
	);
}
