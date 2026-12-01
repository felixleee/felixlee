/** 소개 · 연락처 · 스택 — 화면 문구는 여기서만 고친다 */
export const profile = {
	nameKo: '이재윤',
	nameEn: 'Lee Jae Youn',
	handle: 'jaeyoun.lee',
	roleLine: 'Front-end Developer · UX/UI Designer · Stable & Communicative',
	headline: ['디자인부터', '프론트 개발까지,'],
	headlineEm: '한 사람이 끝까지.',
	lead: '여행·교육·제조 관리자 시스템까지, 화면을 디자인, 설계하고 개발해 온 이재윤입니다.',
	years: '2020 — 2026',
	resume: 'files/lee_resume_ns.pdf',
	whatIDo: ['UX/UI 디자인', '퍼블리싱', '프론트엔드 개발', '운영·유지보수'],
	stack: ['HTML', 'CSS · SCSS', 'Tailwind CSS', 'JavaScript', 'TypeScript', 'jQuery', 'Vue.js', 'Next.js', 'React', 'Redux', '반응형 · 적응형 웹', 'Figma'],
	/** 주력은 아니지만 읽고 고칠 수 있는 정도 — Stack 아래 옅은 칩으로 (Familiar with) */
	familiar: ['SQL (MSSQL · MySQL · PostgreSQL)', 'C# · .NET', 'Node.js', 'Cloudflare Workers', 'PHP'],
	howIWork: {
		title: '고객사와 직접 이야기하며, 한 사람이 처음부터 끝까지.',
		/** icon 은 Home.tsx 의 WORK_ICONS 키 */
		steps: [
			{ icon: 'chat', title: '요구 정리', desc: '고객사와 직접 만나 필요한 것을 정리' },
			{ icon: 'layout', title: '화면 설계 · 디자인', desc: '흐름을 그리고 화면을 디자인' },
			{ icon: 'code', title: '퍼블리싱', desc: '반응형 · 적응형 웹으로 구현' },
			{ icon: 'braces', title: '프론트 개발', desc: 'React · Vue 로 기능을 연결' },
			{ icon: 'cycle', title: '운영 · 유지보수', desc: '오픈 뒤에도 고치고 다듬기' }
		],
		owner: '이 다섯 단계를 모두 직접 합니다'
	},
	/** 첫 화면과 Projects 사이 — 두 단어 사이에서 상자가 펼쳐지며 나오는 문구 (GapReveal, {n} = 프로젝트 수) */
	gap: {
		left: '디자이너',
		right: '개발자',
		title: ['그 사이의 간격을', '줄이려고 노력합니다.'],
		sub: '그동안 디자인 & 개발을 해온 {n}개의 프로젝트입니다.'
	},
	about: [
		'프론트엔드 개발을 중심으로 웹 화면의 설계부터 구현까지 맡아 왔습니다. 마케팅 커뮤니케이션 회사에서 UX/UI 디자인과 퍼블리싱, 웹 프론트 개발을 함께 담당하며 기획서 작성까지 이어 왔고, 이 과정에서 디자인 의도가 실제 화면으로 옮겨지는 흐름을 직접 다뤘습니다. 이후 개발팀에서 웹 프론트 개발과 개발 관련 문서 작성을 맡아 기능 구현과 협업에 필요한 기록을 함께 챙겼습니다.',
		'기술 스택은 ReactJS, Next.js, Vue.js를 중심으로 다루고 있으며, TypeScript와 Tailwind CSS, Redux를 활용한 상태 관리와 스타일링 작업도 해 왔습니다. 디자인 단계에서는 Figma를 사용해 시안을 검토하고, 개발 단계에서는 HTML5, CSS3, Sass 기반으로 화면을 구현합니다. jQuery와 PHP, MySQL 경험도 있어 다양한 환경의 기존 프로젝트를 이해하는 데 도움이 됩니다.',
		'디자인과 개발을 함께 이해하고 있다는 점이 제 가장 큰 강점입니다. 시안의 의도를 놓치지 않으면서도 구현 가능한 구조로 바꾸는 과정에 익숙하며, 팀 안에서 디자이너와 개발자 사이의 간격을 줄이는 역할을 자연스럽게 맡아 왔습니다.'
	],
	photo: 'img/itsme.jpg',
	contact: {
		phone: '010.4534.4084',
		tel: '01045344084',
		email: 'younyoun708@naver.com',
		location: '부산광역시 동래구'
	}
} as const;
