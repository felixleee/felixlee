/**
 * 포트폴리오 프로젝트 데이터 — 카드·필터·히어로 숫자·상세 페이지가 모두 여기서 만들어진다.
 * 새 프로젝트는 이 배열에 하나 추가하면 끝. (최신순으로 둘 것)
 * 경로(thumb, demo, shots)는 저장소 루트 기준이며 화면에서 asset() 으로 바꿔 쓴다.
 */

export type FilterKey = 'demo' | 'side' | 'dev' | 'responsive' | 'adaptive' | 'admin';

export interface CaseStudy {
	/** 어떤 상황에서 시작된 프로젝트인지 (없으면 섹션을 그리지 않음) */
	background?: string[];
	/** 내가 맡아서 한 일 (없으면 섹션을 그리지 않음) */
	did?: string[];
	/** Try it 화면에서 직접 따라 해 볼 수 있는 흐름 */
	flow?: {
		/** 섹션 제목 (기본: 직접 해 보기) */
		title?: string;
		steps: string[];
		links?: { label: string; href: string }[];
		note?: string;
	};
	/** Try it 화면 캡처 (web/public/case/ 아래) */
	shots?: { src: string; caption: string }[];
}

export interface Project {
	slug: string;
	title: string;
	/** YYYY.MM */
	date: string;
	category: string;
	format: '반응형' | '적응형' | 'PC' | '데스크톱 앱' | '웹앱';
	stack?: string;
	/** 카드에 보이는 한 줄 포인트 */
	point: string;
	/** 카드에 보이는 역할 태그 */
	roles: string[];
	tags: FilterKey[];
	thumb: string;
	live?: string;
	demo?: string;
	/** 미리보기 창의 처음 화면 — 모바일 웹으로 만든 프로젝트는 'mo' (기본 PC) */
	demoView?: 'mo';
	/** Windows 실행 파일(.exe) 직접 내려받기 — GitHub 릴리스의 최신 파일 */
	download?: string;
	/** 메인 화면 전체 캡처 (img/full/) — 체험 화면이 없는 프로젝트는 상세 맨 위에서 창 안 자동 스크롤로 보여 줌 */
	fullShot?: string;
	/** 상세 페이지 소개 문단 */
	description: string;
	caseStudy?: CaseStudy;
}

export const FILTERS: { key: FilterKey | 'all'; label: string }[] = [
	{ key: 'all', label: '전체' },
	{ key: 'demo', label: 'Try it' },
	{ key: 'side', label: '개인 프로젝트' },
	{ key: 'dev', label: '프론트 개발' },
	{ key: 'responsive', label: '반응형' },
	{ key: 'adaptive', label: '적응형' },
	{ key: 'admin', label: '관리자' }
];

export const projects: Project[] = [
	{
		slug: 'weather-webgl',
		title: 'On-Haneul',
		date: '2026.12',
		category: '기상 · 대기 환경 지도',
		format: 'PC',
		stack: 'WebGL2 · TypeScript · React',
		point: '공공 기상자료를 바람 입자 · 색 격자로 그리는 기상 지도입니다. 지도 엔진을 라이브러리 없이 WebGL2 로 직접 만들고, 실행 중 외부 요청 없이 돌아가게 했습니다.',
		roles: ['기술 검토 · 설계', 'WebGL2 지도 엔진', '자료 수집 · 정적 배포'],
		tags: ['dev'],
		thumb: 'img/weather-webgl.jpg',
		// 정적판(npm run static:build)을 Cloudflare Workers 에 올린 공개 주소 — frame-ancestors 'self' 라 창 안 미리보기는 없음
		live: 'https://on-haneul.youn7084084.workers.dev',
		description: '환경 모니터링 화면에 들어갈 기상 지도를 외부 지도 · API · CDN 없이 만들 수 있는지 확인한 기술 검증 파일럿입니다. 미국 기상청 GFS 예보 자료를 직접 받아 풀고, 바람 · 기온 · 강수 같은 기상 요소를 고도별로 WebGL2 로 그립니다. 대기질 측정소와 사업장은 모의 자료로, 그 위에 궤적 · 확산 계산을 얹었습니다.',
		caseStudy: {
			did: [
				'라이브러리 없는 WebGL2 지도 엔진 — 바람 입자, 색 격자, 등치선, 해안선 · 행정구역 바탕지도',
				'GFS 예보 자료(GRIB2) 디코더를 직접 구현해 받기 · 변환, 발표 일정에 맞춘 자동 동기화',
				'고도(기압면) 사이 보간, 지점 예보, 선을 그어 보는 거리 × 고도 단면',
				'측정소 값 보간(IDW), 역추적 · 정추적 궤적, 입자로 계산하는 확산 농도 면',
				'1 · 2 · 4칸 분할 화면 — 칸마다 다른 요소 · 고도, 같은 시간으로 함께 재생',
				'남한 시군구 · 읍면동 경계와 이름 4,800여 곳, 확대 13단계까지',
				'서버 없는 정적판 — 지점 예보 · 궤적 · 확산을 서버와 같은 코드로 브라우저가 계산'
			],
			flow: {
				title: '직접 써 보기',
				steps: [
					'오른쪽 위에서 바람 · 기온 · 습도 · 강수 같은 요소를 바꾸고, 그 아래 슬라이더로 고도(기압면)를 고릅니다',
					'아래 타임라인의 재생을 누르면 앞으로 5일 동안의 예보가 시간대로 움직입니다',
					'지도를 누르면 그 지점의 값이 나오고, 지점 예보 · 역추적 · 정추적 · 확산을 볼 수 있습니다',
					'오른쪽 위 1 · 2 · 4칸 버튼으로 화면을 나눠 요소 · 고도를 칸마다 따로 봅니다'
				],
				links: [{ label: 'On-Haneul 열기 (Live)', href: 'https://on-haneul.youn7084084.workers.dev' }],
				note: '기상 자료는 공개된 GFS 예보이고, 대기질 측정소 · 사업장은 모두 모의 자료입니다. 공개 주소는 서버 없이 올린 정적판이라 새 예보를 자동으로 받지는 않습니다.'
			},
			shots: [
				{ src: 'case/weather-split.jpg', caption: '4칸 분할 — 지면 바람 · 850hPa 바람 · 기온 · 해면기압을 같은 시간으로' },
				{ src: 'case/weather-spread.jpg', caption: '지도를 눌러 본 확산 — 입자가 퍼진 정도와 주변 가상 사업장' }
			]
		}
	},
	{
		slug: 'arc',
		title: '파일 보관·복원 플랫폼',
		date: '2026.11',
		category: '스토리지 계층화 · 결재 복원',
		format: 'PC',
		stack: 'React 19 · TypeScript · elkjs',
		point: '오래된 공유 드라이브 파일을 값싼 보관 저장소로 옮기고 원래 자리에 바로가기를 남겨, 필요할 때 결재를 거쳐 되돌려 받는 웹입니다.',
		roles: ['화면 설계 · 디자인', '프론트 개발', '다국어(한국어 · 영어)'],
		tags: ['demo', 'dev', 'admin'],
		thumb: 'img/arc.jpg',
		demo: 'arc/',
		description: '공유 드라이브에서 오래된 파일을 보관 계층으로 옮기고 원래 폴더에는 바로가기(.url)만 남기는 스토리지 계층화 플랫폼의 웹 화면입니다. 임직원은 바로가기를 눌러 복원을 요청하고 결재가 나면 파일이 원래 폴더로 돌아오며, 관리자는 이관 회차 · 바로가기 생성 · 복원 작업을 대시보드에서 살핍니다. 조직 개편에 따라 바뀐 부서 이력을 계보도로 그립니다.',
		caseStudy: {
			did: [
				'복원 흐름 — 결재 요청 · 결재함 · 복원 요청 · 복원 이력, 진행 상태와 완료 알림',
				'관리자 대시보드 — 조치가 필요한 항목, 바로가기 생성 · 복원 요청 현황, 작업 대기열',
				'배치 · 이관 이력 — 회차 가져오기, 실패 회차 다시 시도, 바로가기 일괄 재시도',
				'부서 이동 이력과 부서 계보도 (elkjs 로 연도별 배치, 미니맵 · 확대 축소)',
				'설정 변경은 사유를 받아 이력으로 남김, 결재 대리인 · 로그인 이력 · 역할',
				'한국어 · 영어 전환'
			],
			flow: {
				steps: [
					'임직원 역할로 들어가 결재 요청에 담긴 보관 파일을 보고, 바로가기 열기로 파일을 더 담습니다',
					'사유를 적어 결재를 요청하고, 결재함에서 승인합니다',
					'복원 요청에서 대기 → 진행 중 → 완료로 바뀌는 것을 봅니다 (약 40초)',
					'인프라 관리자 역할로 들어가 대시보드와 부서 계보도를 봅니다'
				],
				links: [{ label: '파일 보관·복원 플랫폼 열기', href: 'arc/' }],
				note: '회사 · 부서 · 사람 · 파일은 모두 지어낸 가상 데이터이고, 바꾼 내용은 지금 쓰는 브라우저에만 저장됩니다. 복원에 걸리는 시간은 체험판에서 짧게 줄였습니다.'
			},
			shots: [
				{ src: 'case/arc-restore.jpg', caption: '결재 요청 — 바로가기로 담은 보관 파일과 사유' },
				{ src: 'case/arc-lineage.jpg', caption: '부서 계보도 — 연도별 신설 · 통합 · 분리 · 이름 변경' }
			]
		}
	},
	{
		slug: 'cad-label-system',
		title: 'CAD 라벨링',
		date: '2026.11',
		category: 'CAD 도면 라벨링 · 부품 검사',
		format: 'PC',
		stack: 'React · TypeScript · dxf-viewer',
		point: 'CAD 도면을 브라우저에서 열어 설비 · 구역에 라벨을 달고, 부품 도면은 치수를 눌러 검사기준표를 만드는 웹앱입니다.',
		roles: ['라이브러리 검토 · 설계', '프론트 개발', 'DWG 변환 서버'],
		tags: ['demo', 'dev'],
		thumb: 'img/cad-label.jpg',
		demo: 'cad-label-system/#/start',
		description: 'CAD 도면에 설비 · 카메라 · 센서 · 구역 같은 라벨을 얹어 위치 정보를 정리하는 파일럿입니다. DXF 는 서버 없이 브라우저만으로 열고 라벨은 브라우저(IndexedDB)에 저장하며, DWG 는 .NET 변환 서버(ACadSharp)를 거쳐 엽니다. 부품 도면에서는 치수를 눌러 검사 풍선을 달면 기준값 · 공차를 읽어 검사기준표와 측정 기록을 만듭니다.',
		caseStudy: {
			did: [
				'2D 도면 라이브러리 비교와 설계 — 포맷별 그리기 엔진 · DWG 읽는 경로 · 좌표계 · 데이터 모델',
				'DXF 뷰어 위의 점 · 사각형 · 다각형 라벨, 속성 · 분류 관리, 검색, 실행 취소',
				'레이어 · 블록 · 글자 묶음별로 켜고 끄기, 요소 골라 숨기기, 미니맵',
				'라벨 내보내기 — JSON · CSV · 라벨 DXF, 원본 위에 라벨을 얹은 DXF',
				'DWG 를 바로 올리는 .NET 변환 서버 (뷰어가 못 그리는 지시선 · 다중선 · 표를 풀어 넣기)',
				'부품 도면 검사 — 치수를 눌러 풍선, 기준값 · 공차 읽기, 검사기준표 · 측정 기록 · CSV',
				'38MB 도면을 약 2.9초에 열고, 라벨 1,000개를 얹어도 화면 이동이 끊기지 않게'
			],
			flow: {
				steps: [
					'공장 배치도(샘플)에 미리 달아 둔 설비 · 카메라 · 구역 라벨을 눌러 속성을 봅니다',
					'도구막대에서 점 · 사각형 · 다각형을 골라 도면을 누르면 새 라벨이 생깁니다',
					'왼쪽 레이어 패널에서 레이어와 묶음을 켜고 끄며 도면을 정리합니다',
					'도면 탭에서 부품 도면(샘플)을 열고, 검사 항목(B) 도구로 치수를 누르면 풍선과 검사기준표가 만들어집니다'
				],
				links: [{ label: 'CAD 라벨링 열기', href: 'cad-label-system/#/start' }],
				note: '도면은 모두 직접 만든 샘플이고, 라벨은 지금 쓰는 브라우저에만 저장됩니다. 체험판에는 변환 서버가 없어 DWG 올리기와 원본+라벨 DXF 는 빠져 있습니다.'
			},
			shots: [
				{ src: 'case/cad-labels.jpg', caption: '공장 배치도 — 설비 · 카메라 · 구역 라벨과 속성' },
				{ src: 'case/cad-inspect.jpg', caption: '부품 도면 — 치수를 눌러 만든 검사 풍선과 검사기준표' }
			]
		}
	},
	{
		slug: 'moyeo',
		title: 'MOYEO',
		date: '2026.11',
		category: '팀 모임 날짜 찾기',
		format: '웹앱',
		stack: 'Cloudflare Workers · D1',
		point: '팀원들이 안 되는 날을 적으면 다 같이 모일 수 있는 날을 찾아 주는 웹앱입니다. 날짜 · 시간대 · 장소 투표까지 화면부터 서버 · DB 를 직접 만들었습니다.',
		roles: ['기획 · 디자인', '프론트 · 백엔드', '서버리스 배포'],
		tags: ['demo', 'side', 'dev'],
		thumb: 'img/moyeo.jpg',
		live: 'https://moyeo.youn7084084.workers.dev',
		// 체험판: 서버(Workers · D1) 대신 브라우저 안에서 같은 worker.js 를 sql.js 로 돌림 — D:\MOYEO 의 portfolio-demo 브랜치, npm run build:demo
		demo: 'moyeo/',
		description: '팀원들이 각자 휴가 · 출장 · 교육처럼 안 되는 날을 달력에 적으면, 팀 전체가 모일 수 있는 날을 찾아 주는 웹앱입니다. 모임마다 날짜 · 시간대(점심 · 저녁) · 장소를 투표하고, 확정하면 팀원에게 앱 알림이 갑니다.',
		caseStudy: {
			did: [
				'프레임워크 없는 단일 파일 화면 (HTML · CSS · JS)',
				'Workers API 와 D1(SQLite) 스키마 설계 — 팀 · 팀원 · 안 되는 날 · 모임 · 투표 · 장소',
				'6자리 팀 PIN 으로 들어오고, 팀 안에서는 각자 정한 ID 로 로그인 (ID 는 해시로만 저장)',
				'안 되는 날은 종일 · 점심만 · 저녁만으로 — 반차 · 외근이면 모임에 빠지는 쪽만 적기',
				'모임별 날짜 · 시간대 · 장소 투표, 가장 유력한 안과 투표 완료 인원 표시, 확정',
				'호스트 · 스태프 권한과 기간 범위 · 주말 포함 같은 팀 설정',
				'PWA · 웹 푸시 알림 (새 모임 · 모임 확정)'
			],
			flow: {
				title: '직접 써 보기',
				steps: [
					'Try it 을 열면 가상 팀 \'디자인·개발팀\'에 호스트(하늘)로 들어가 있습니다',
					'달력에서 날짜를 눌러 휴가 · 출장 · 교육 같은 안 되는 날을 적습니다 — 다 같이 되는 날과 점심만 · 저녁만 되는 날이 달력에 표시됩니다',
					'모임 정하기에서 날짜 · 시간대 · 장소를 투표하고, 호스트로서 모임을 확정합니다',
					'실제 서비스에서는 팀을 만들면 6자리 PIN 이 나오고, 팀원은 PIN 으로 들어와 이름과 ID 를 등록합니다'
				],
				links: [
					{ label: '체험 화면 열기', href: 'moyeo/' },
					{ label: '실제 서비스 (Live)', href: 'https://moyeo.youn7084084.workers.dev' }
				],
				note: 'Try it 은 서버 대신 브라우저 안에서 같은 서버 코드를 돌리는 체험판이라, 남긴 데이터는 지금 쓰는 브라우저에만 저장되고 앱 알림은 빠져 있습니다. 실제 서비스(Live)에서 만든 팀은 실제 서버에 저장됩니다. 팀 · 이름 · 일정은 모두 가상 데이터입니다.'
			},
			shots: [
				{ src: 'case/moyeo-board.jpg', caption: '모임 정하기 — 날짜 · 시간대 · 장소 투표와 지금 가장 유력한 안' },
				{ src: 'case/moyeo-day.jpg', caption: '날짜를 누르면 그날 안 되는 사람을 보고 내 일정을 적습니다' }
			]
		}
	},
	// 회사 업무 시스템 4개(QDP · GWM · ARC · VMS — 원래 이름 대신 가제) — 체험판은 회사 흔적을 뺀 별도 복사본(D:\toy\company-demo)의 빌드. 데이터 · 회사 · 사람은 모두 가상
	{
		slug: 'qdp',
		title: '품질 데이터 플랫폼',
		date: '2026.10',
		category: '협력사 수입검사 · 품질 분석',
		format: 'PC',
		stack: 'React · DevExtreme · Recoil',
		point: '협력사가 올린 수입검사 결과(접촉식 측정 · 비전 검사)를 한곳에 모아, 불량률 알람과 파레토 · 관리도 차트로 품질을 살피는 제조 현장 웹입니다.',
		roles: ['화면 설계', '프론트 개발', '운영 · 유지보수'],
		tags: ['demo', 'dev', 'admin'],
		thumb: 'img/qdp.jpg',
		demo: 'qdp/',
		description: '협력사가 보낸 수입검사 데이터를 공장 · 협력사 · 설비 · 품번별로 모아 보는 웹 플랫폼입니다. 불량률이 기준을 넘으면 알람을 띄우고, 결과 추이 · 정상품 추이를 파레토 · P 관리도 · I-MR 관리도로 보여 줍니다. NG 결과 정정과 비전 검사 모델 배포, 검사 기준 정보 관리까지 한 화면 틀(MDI 탭) 안에서 다룹니다.',
		caseStudy: {
			did: [
				'대시보드 — 공지 · 불량률 알람 · 최근 검사 · 시간대별 합격률 추이',
				'접촉식 측정 · 비전 검사 통계 — KPI, 불량 파레토, NG 행을 고르면 검사 이미지',
				'결과 추이 · 정상품 추이 — P 관리도와 품목별 I-MR 관리도',
				'NG 결과 정정 — 정정값 · 사유 입력, 일괄 정정, 성적서 활용구간은 읽기 전용',
				'비전 검사 모델 배포 — 모델 ZIP 올리기 · 내려받기 · 삭제',
				'기준 정보 11개 화면과 협력사 계정의 메뉴 · 데이터 범위 제한'
			],
			flow: {
				steps: [
					'로그인 화면의 체험 계정 자동 입력으로 들어가 대시보드의 알람과 합격률 추이를 봅니다',
					'협력사 메뉴에서 비전 검사 통계를 열고 NG 행을 눌러 검사 이미지를 봅니다',
					'정상품 추이에서 품목을 골라 I-MR 관리도를 봅니다',
					'검사 결과 정정에서 정정값과 사유를 넣고 저장합니다'
				],
				links: [{ label: '품질 데이터 플랫폼 열기', href: 'qdp/' }],
				note: '회사 · 협력사 · 품번 · 사람은 모두 지어낸 가상 데이터이고, 바꾼 내용은 지금 쓰는 브라우저에만 저장됩니다. 체험판은 UI 라이브러리(DevExtreme) 라이선스 키 없이 빌드해 위쪽에 평가판 안내가 보입니다.'
			},
			shots: [
				{ src: 'case/qdp-vision.jpg', caption: '비전 검사 통계 — KPI · 불량 파레토와 검사 목록' },
				{ src: 'case/qdp-ng.jpg', caption: '검사 결과 정정 — 여러 화면을 MDI 탭으로 열어 두고 작업' }
			]
		}
	},
	{
		slug: 'vms',
		title: '비전 검사 관제 시스템',
		date: '2026.10',
		category: 'AI 비전 검사 · 학습 데이터',
		format: 'PC',
		stack: 'React · TypeScript · Chart.js',
		point: '제조 라인의 AI 비전 검사와 공정 품질을 한 화면에서 보고, 검사 이미지에 라벨을 달아 학습 데이터셋을 만들고 모델을 설비에 배포하는 관제 웹입니다.',
		roles: ['화면 설계', '프론트 개발', '이미지 라벨링 도구'],
		tags: ['demo', 'dev', 'admin'],
		thumb: 'img/vms.jpg',
		demo: 'vms/',
		description: 'AI 비전 검사 결과와 압입 공정 품질, 공정별 전력 사용량을 한 화면에 모아 보는 관제 시스템입니다. NG 이미지를 확인하고 조치를 남기며, 검사 이미지에 라벨을 달아 데이터셋을 만들고 학습된 검사 모델을 설비로 배포하는 흐름까지 다룹니다.',
		caseStudy: {
			did: [
				'통합 대시보드 — 비전 · 공정 · 전력 KPI, 라인별 NG율 추이, 유형별 NG 분포, 시간대 부하',
				'비전 · 품질 대시보드 — NG 이미지 목록과 상세, 조치 사항 · 정정',
				'이미지 라벨링 — 사각형 · 다각형 라벨, 확대 · 이동 · 회전, 라벨 정의',
				'데이터셋 — 가져오기, 분류, 설정',
				'검사 모델 배포와 사용자 · 역할 관리'
			],
			flow: {
				steps: [
					'체험 계정으로 들어가 통합 대시보드에서 비전 · 공정 · 전력 현황을 봅니다',
					'비전 NG 모니터링에서 유형별 추이를 보고, 이미지 보기로 NG 이미지를 엽니다',
					'데이터셋에서 이미지 라벨링을 열고, 도형 도구로 결함에 라벨을 달아 저장합니다'
				],
				links: [{ label: '비전 검사 관제 시스템 열기', href: 'vms/' }],
				note: '사업장 · 설비 · 사람은 모두 지어낸 가상 데이터이고, 검사 이미지는 캔버스로 그린 가상 부품입니다. 바꾼 내용은 지금 쓰는 브라우저에만 저장됩니다.'
			},
			shots: [
				{ src: 'case/vms-labeling.jpg', caption: '이미지 라벨링 — 가상 부품 이미지에 결함 라벨 달기' },
				{ src: 'case/vms-vision-ng.jpg', caption: '비전 NG 모니터링 — 유형별 NG 발생 추이와 누적 검출률' }
			]
		}
	},
	{
		slug: 'mdeautify',
		title: 'MDeautify',
		date: '2026.07',
		category: '마크다운 → PDF 변환 앱',
		format: '데스크톱 앱',
		stack: 'JavaScript · Neutralino',
		point: '마크다운을 넣으면 표지 · 표 · 다이어그램까지 보고서처럼 정돈된 PDF로 바꿔 주는 오프라인 앱입니다.',
		roles: ['기획 · 디자인', '개발', 'exe 배포'],
		tags: ['side', 'dev'],
		thumb: 'img/mdeautify.jpg',
		download: 'https://github.com/felixleee/MDeautify/releases/latest/download/MDeautify.exe',
		description: '마크다운(.md) 문서를 페이지 단위로 정돈된 PDF로 바꿔 주는 데스크톱 앱입니다. 왼쪽에 원문, 오른쪽에 실제 PDF 모양을 나란히 보면서 테마 · 글꼴 · 여백 · 목차 · 머리말을 고르고, 인터넷 없이 exe 파일 하나로 동작합니다.',
		caseStudy: {
			background: [
				'업무 문서를 마크다운으로 쓰는 일이 많은데, 그대로 PDF로 뽑으면 보고서처럼 보이지 않아 매번 손으로 다시 꾸며야 했습니다.',
				'사내망이나 오프라인에서도 설치 없이 바로 쓸 수 있도록, 파일 하나로 끝나는 데스크톱 앱으로 만들었습니다.'
			],
			did: [
				'기획 · UI 디자인 · 개발 · 빌드 · 배포를 직접 진행 (커밋 90여 개, v1.8 까지 릴리스)',
				'Paged.js 로 A4 페이지 나눔 미리보기 — 표지 · 자동 목차 · 머리말 · 바닥글 · 쪽 번호',
				'Mermaid 다이어그램 · KaTeX 수식 · 코드 구문 강조를 PDF에 그대로 담기',
				'여러 문서 탭 · 파일 탐색기 · 찾기 · 자동 저장 · 비정상 종료 복구',
				'설치된 Claude Code CLI 를 이용하는 AI 작성 도우미 — API 키를 앱에 저장하지 않는 구조',
				'폰트 · 라이브러리를 모두 넣은 단일 HTML / 단일 exe 빌드 스크립트'
			],
			flow: {
				title: '직접 써 보기',
				steps: [
					'MDeautify.exe 를 내려받아 실행합니다 (설치 없음)',
					'.md 파일을 창에 끌어다 놓습니다',
					'오른쪽 미리보기를 보며 PDF 설정에서 테마 · 글꼴 · 여백을 바꿉니다',
					'[PDF 저장] 을 누르면 미리보기 그대로 PDF가 저장됩니다'
				],
				links: [{ label: 'MDeautify 내려받기 (.exe)', href: 'https://github.com/felixleee/MDeautify/releases/latest/download/MDeautify.exe' }],
				note: 'Windows 용입니다. 아래 화면 속 사용 안내서도 MDeautify 로 만든 문서입니다.'
			},
			shots: [
				{ src: 'case/mdeautify-cover.jpg', caption: '원문과 PDF 미리보기 — 머리 정보로 표지를 자동으로 만듭니다' },
				{ src: 'case/mdeautify-diagram.jpg', caption: 'Mermaid 다이어그램 · 섹션 배지 · 인용 상자' },
				{ src: 'case/mdeautify-settings.jpg', caption: 'PDF 설정 — 테마 색 · 글꼴 · 여백 · 목차 · 머리말' },
				{ src: 'case/mdeautify-ai.jpg', caption: 'AI 작성 도우미 패널 (브라우저에서는 모의 응답)' }
			]
		}
	},
	{
		slug: 'whoscoffee',
		title: 'WHOSCOFFEE',
		date: '2026.07',
		category: '커피 순번 알리미',
		format: '웹앱',
		stack: 'Cloudflare Workers · D1',
		point: '둘이 번갈아 커피를 살 때 다음 차례를 알려 주는 웹앱입니다. 화면부터 서버 · DB · 앱 창까지 직접 만들었습니다.',
		roles: ['기획 · 디자인', '프론트 · 백엔드', '서버리스 배포'],
		tags: ['side', 'dev'],
		thumb: 'img/whoscoffee.jpg',
		download: 'https://github.com/felixleee/WHOSCOFFEE/releases/latest/download/WHOSCOFFEE.exe',
		live: 'https://whoscoffee.youn7084084.workers.dev',
		description: "동료와 번갈아 커피를 사는 '품앗이' 순번을 알려 주는 2인용 웹앱입니다. 날짜 계산 없이, 커피를 산 사람이 도장을 찍으면 차례가 상대에게 넘어갑니다. 브라우저로 바로 쓰거나 주소창 없는 데스크톱 앱 창으로 띄울 수 있습니다.",
		caseStudy: {
			background: [
				'동료와 커피를 번갈아 사는데, 누구 차례인지 매번 헷갈려서 직접 만들었습니다.',
				'처음엔 내 PC에서 도는 Node 서버였지만, PC를 켜 두지 않아도 되도록 Cloudflare Workers + D1 서버리스로 옮겼습니다.'
			],
			did: [
				'프레임워크 없는 단일 파일 화면 (HTML · CSS · JS), 라이트 · 다크 테마',
				'Workers API 와 D1(SQLite) 스키마 설계 — 방 · 멤버 · 도장 · 세션 · 취소 요청',
				'4자리 PIN 으로 둘을 잇는 멀티룸, 기기가 바뀌어도 유지되는 사용자 키',
				'마지막 기록 취소는 상대가 승인해야 반영되는 승인제',
				'서버에 못 닿을 때 마지막 상태를 보여 주는 오프라인 캐시, PWA · 웹 푸시 알림',
				'C# + WebView2 로 주소창 없는 데스크톱 앱 창 (단일 exe)'
			],
			flow: {
				title: '직접 써 보기',
				steps: [
					'방을 만들면 4자리 PIN 이 나옵니다',
					'상대가 PIN 으로 들어오면 둘이 연결됩니다',
					'커피를 산 사람이 [품앗이 수행] 도장을 찍으면 차례가 넘어갑니다',
					'지난 기록은 리스트나 달력으로 봅니다'
				],
				links: [
					{ label: 'WHOSCOFFEE 열기', href: 'https://whoscoffee.youn7084084.workers.dev' },
					{ label: '앱 창 내려받기 (.exe)', href: 'https://github.com/felixleee/WHOSCOFFEE/releases/latest/download/WHOSCOFFEE.exe' }
				],
				note: '실제로 쓰고 있는 서비스입니다. 아래 화면의 이름 · 기록은 가상 데이터입니다.'
			},
			shots: [
				{ src: 'case/wc-turn.jpg', caption: '차례가 돌아오면 알려 주고, 도장을 찍으면 상대에게 넘어갑니다' },
				{ src: 'case/wc-history.jpg', caption: '달력으로 보는 기록 · 다크 모드' }
			]
		}
	},
	{
		slug: 'mdocify',
		title: 'MDocify',
		date: '2026.07',
		category: '마크다운 → Word 변환 앱',
		format: '데스크톱 앱',
		stack: 'JavaScript · docx.js',
		point: 'MDeautify 의 자매 앱입니다. 마크다운을 받는 사람이 고칠 수 있는 Word(.docx) 문서로 바꿉니다.',
		roles: ['기획 · 디자인', '개발', 'exe 배포'],
		tags: ['side', 'dev'],
		thumb: 'img/mdocify.jpg',
		download: 'https://github.com/felixleee/MDocify/releases/latest/download/MDocify.exe',
		description: '마크다운(.md)을 Word(.docx)로 바꿔 주는 데스크톱 앱입니다. MDeautify 와 같은 화면 구조로, 왼쪽에서 편집하고 오른쪽에서 문서 모양을 확인한 뒤 .docx 로 저장합니다.',
		caseStudy: {
			background: ['PDF 는 받는 쪽에서 고칠 수 없어서, 함께 수정해야 하는 문서는 Word 파일이 필요했습니다.'],
			did: [
				'마크다운 → docx 변환기 작성 — 제목 · 표 · 목록 · 인용 · 코드 블록 스타일 연결',
				'Mermaid 다이어그램을 이미지로 바꿔 문서에 넣기',
				'MDeautify 와 편집기 · 탭 · 미리보기 · 자동 복구를 함께 쓰는 구조',
				'앱 안에서 새 버전을 알려 주는 업데이트 확인'
			],
			shots: [
				{ src: 'case/mdocify-cover.jpg', caption: '머리 정보로 만든 표지' },
				{ src: 'case/mdocify-body.jpg', caption: '본문 — 표 · 인용 · 코드 블록' }
			]
		}
	},
	{
		slug: 'mdhwpxify',
		title: 'MDhwpxify',
		date: '2026.07',
		category: '마크다운 → 한글(.hwpx) 변환 앱',
		format: '데스크톱 앱',
		stack: 'JavaScript · hwpxjs',
		point: '마크다운을 한글(.hwpx) 문서로 바꿉니다. 보고서 · 매뉴얼 같은 공문서 양식을 골라 저장할 수 있습니다.',
		roles: ['기획 · 디자인', '개발', 'exe 배포'],
		tags: ['side', 'dev'],
		thumb: 'img/mdhwpxify.jpg',
		download: 'https://github.com/felixleee/MDhwpxify/releases/latest/download/MDhwpxify.exe',
		description: '마크다운(.md)을 한글 문서(.hwpx)로 바꿔 주는 데스크톱 앱입니다. MDeautify(PDF) · MDocify(Word) 에 이은 세 번째 자매 앱으로, 한글 파일로 내야 하는 보고 문서를 위해 만들었습니다.',
		caseStudy: {
			background: ['공공 · 사내 보고는 한글(.hwpx) 파일로 내야 할 때가 많아, 마크다운 원본 하나로 PDF · Word · 한글을 모두 만들 수 있게 했습니다.'],
			did: [
				'hwpxjs 라이브러리를 브라우저용으로 묶어 넣고 마크다운 → hwpx 변환기 작성',
				'보고서 · 매뉴얼 등 공문서 양식 템플릿',
				'표지 · 머리말 · 바닥글 설정과 A4 미리보기'
			],
			shots: [
				{ src: 'case/mdhwpxify-cover.jpg', caption: '보고서 양식 표지' },
				{ src: 'case/mdhwpxify-body.jpg', caption: '본문 — 공문서 스타일 제목 · 표 · 목록' }
			]
		}
	},
	{
		slug: 'rvm',
		title: '로봇 비전 관리 시스템',
		date: '2026.02',
		category: '머신 비전 검사 · 로봇 연동',
		format: 'PC',
		stack: 'React 19 · TypeScript · react-image-label',
		point: '생산 라인의 카메라 채널마다 비전 검사 프로그램을 돌리고, OK/NG 판정 · 측정값 · 로봇 픽업 좌표를 실시간으로 보는 운영 웹입니다.',
		roles: ['화면 설계 · 디자인', '프론트 개발', '검사 영역 그리기 도구'],
		tags: ['demo', 'dev', 'admin'],
		thumb: 'img/rvm.jpg',
		demo: 'rvm/',
		description: '머신 비전 검사 장비를 운영하는 웹 콘솔입니다. 카메라 채널마다 검사 프로그램이 돌며 OK/NG 판정과 측정값, 로봇이 집을 위치(X · Y · Z · Rx · Ry · Rz)를 보여 줍니다. 엔지니어는 필터 · 검사 도구 단계를 쌓아 프로그램을 만들고, 이미지 위에 검사 영역을 그려 설정합니다.',
		caseStudy: {
			did: [
				'홈 — 4채널 비전 뷰어, OK/NG 수 · NG율, 시작 · 정지 · 트리거, 변수 · 위치 · 입출력 · 로그 결과 탭',
				'비전 솔루션 관리 — 검색 · 정렬, 등록 · 수정 · 활성화',
				'비전 프로그램 설정 — 도구 단계 추가 · 순서 · 켜고 끄기, 사각형 · 점 · 선 · 원 · 다각형 검사 영역',
				'카메라 · 조명(채널별 밝기) · PLC 설정과 로봇 위치값, 테스트 실행',
				'로그 뷰어 — 레벨 · 구분 · 검색어로 거르기, 페이지 나눔'
			],
			flow: {
				steps: [
					'홈에서 4개 채널의 검사 화면과 OK/NG 판정을 보고, Trigger 로 한 번 더 검사합니다',
					'비전 프로그램 관리에서 프로그램 설정을 열고, 도구를 골라 이미지에 검사 영역을 그린 뒤 저장합니다',
					'테스트 실행 후 ITEM 탭에서 로봇 좌표 결과를 봅니다',
					'로그 뷰어에서 ERR · WRN 만 골라 봅니다'
				],
				links: [{ label: '로봇 비전 관리 시스템 열기', href: 'rvm/' }],
				note: '솔루션 · 프로그램 · 장비 · 로그는 모두 지어낸 가상 데이터이고, 검사 이미지는 브라우저에서 그린 가상 부품(SYNTHETIC SAMPLE)입니다. 바꾼 내용은 지금 쓰는 브라우저에만 저장됩니다.'
			},
			shots: [
				{ src: 'case/rvm-setting.jpg', caption: '프로그램 설정 — 도구 단계와 이미지 위 검사 영역' },
				{ src: 'case/rvm-log.jpg', caption: '로그 뷰어 — 경고 · 오류만 골라 보기' }
			]
		}
	},
	{
		slug: 'pcs',
		title: '제품 원가 관리 시스템',
		date: '2025.09',
		category: '견적 원가 · 사업성 · 투자심의',
		format: 'PC',
		stack: 'Vue 3 · TypeScript · DevExtreme',
		point: '고객사 견적 요청(RFQ)부터 원가 계산, 사업성 검토(NPV · IRR · 회수 기간), 개발 목표 원가, 투자심의까지 한 흐름으로 잇는 제조사 원가 관리 웹입니다.',
		roles: ['화면 설계', '프론트 개발', '보고서 · 엑셀 출력'],
		tags: ['demo', 'dev', 'admin'],
		thumb: 'img/pcs.jpg',
		demo: 'pcs/',
		description: '제조사의 견적 · 원가 업무를 한 시스템으로 묶은 웹입니다. 원가 담당자가 RFQ 마다 공정 · 사업장 · 연도별 물량을 넣으면 견적 원가와 사업성이 계산되고, 설계 변경에 따른 원가 변동은 COST IMPACT 로 남습니다. 수주한 건은 개발 목표 원가와 투자심의 안건 관리로 이어집니다.',
		caseStudy: {
			did: [
				'대시보드 — 수주 결과 추이, 상위 5개 품목군 · 고객사 · 사업장, 최근 RFQ · 목표 원가 비교, 투자 현황',
				'종합현황과 RFQ 상세 — 사업성 시뮬레이터 · 원가 세부내역 · 연도별 정보 · 재료비 · COST IMPACT 탭, 임시 저장 · 확정',
				'RFQ 보고서 — 인쇄 · PDF 내려받기',
				'개발 목표 원가 — 목록 · 상세 · 수정 · 확정',
				'투자심의 — KPI · 안건 카드, 안건 · 후속 조치 · 사후 검토 · 메모',
				'사용자 · 권한 · 다국어 · 코드 관리 11개 화면, 목록마다 엑셀 내보내기'
			],
			flow: {
				steps: [
					'로그인 화면에서 역할을 고르고 체험 계정 자동 입력으로 들어가 대시보드를 봅니다',
					'종합현황에서 PLAN-CODE 를 펼쳐 RFQ 를 열고, 사업성 시뮬레이터 탭에서 NPV · IRR 을 봅니다',
					'보고서 다운로드로 RFQ 보고서를 열어 인쇄하거나 PDF 로 받습니다',
					'개발목표원가에서 한 건을 열어 수주 원가와 목표 원가를 비교합니다'
				],
				links: [{ label: '제품 원가 관리 시스템 열기', href: 'pcs/' }],
				note: '체험 계정은 admin · cost.lee · sales.park 이고 비밀번호는 모두 demo1234 입니다. 고객사 · 품목 · 사업장 · 사람 · 금액은 모두 지어낸 가상 데이터이고, 바꾼 내용은 지금 쓰는 브라우저에만 저장됩니다. 체험판은 DevExtreme 라이선스 키 없이 빌드해 평가판 안내가 보입니다.'
			},
			shots: [
				{ src: 'case/pcs-report.jpg', caption: 'RFQ 보고서 — 기본 정보 · 특이사항 · 연도별 물량' },
				{ src: 'case/pcs-target.jpg', caption: '개발 목표 원가 — 수주 원가와 목표 원가 비교' }
			]
		}
	},
	{
		slug: 'gwm',
		title: '해외창고관리 시스템',
		date: '2025.04',
		category: '부품 물류 · 입출고 관리',
		format: 'PC',
		stack: 'Vue 3 · TypeScript · DevExtreme',
		point: '본사에서 해외 창고로 보내는 부품 팔레트를 출항 · 운송 추적 · 입고 · 출고 · 재고 마감까지 따라가는 물류 웹입니다. 본사 · 센터 · 운송사가 각자 맡은 부분만 봅니다.',
		roles: ['화면 설계', '프론트 개발', '다국어 · 권한'],
		tags: ['demo', 'dev', 'admin'],
		thumb: 'img/gwm.jpg',
		demo: 'gwm/',
		description: '해외 부품 창고의 입출고를 관리하는 웹 시스템입니다. 운송사는 컨테이너 운송 상태를 엑셀로 올리고, 해외 센터는 팔레트를 스캔해 입고 · 출고하며, 본사는 품목별 · 팔레트별 재고와 월 마감을 확인합니다. 역할마다 메뉴와 볼 수 있는 센터 · 운송사 데이터가 달라집니다.',
		caseStudy: {
			did: [
				'운송 추적 — 목록 · 수정 이력, 엑셀 올리기(샘플 받기 → 올리기 → 확인 → 반영)',
				'입고 · 출고 — 도착일 입력, 스캔 엑셀 올리기, 출고 · 보류 · 폐기 · 취소, 남은 수량 검사',
				'납품서(Delivery Note) 팝업과 인쇄',
				'재고 — 운송 중 재고(품목별 · 팔레트별), 일별 재고, 선입선출, 수량 조정',
				'월 입출고 확정 · 취소와 사용자 · 권한 · 다국어 문구 · 기준 정보 관리',
				'역할별 메뉴(본사 · 센터 · 운송사)와 센터 · 운송사 단위 데이터 범위'
			],
			flow: {
				steps: [
					'체험 계정 자동 입력으로 들어가 팔레트별 출고 관리에서 출고 대기 팔레트를 봅니다',
					'운송 추적 목록에서 샘플 엑셀을 받아 그대로 올리고, 확인 후 반영합니다',
					'입고 화면에서 도착일을 넣거나 입고 스캔 엑셀을 올립니다',
					'로그아웃 후 센터 · 운송사 계정으로 들어가 보이는 메뉴와 데이터가 달라지는지 봅니다'
				],
				links: [{ label: '해외창고관리 시스템 열기', href: 'gwm/' }],
				note: '체험 계정은 admin · hq.manager · center.rtm · fwd.bluewave 이고 비밀번호는 모두 demo1234 입니다. 창고 · 거래처 · 품번 · 사람은 모두 지어낸 가상 데이터이고, 바꾼 내용은 지금 쓰는 브라우저에만 저장됩니다. 체험판은 DevExtreme 라이선스 키 없이 빌드해 평가판 안내가 보입니다.'
			},
			shots: [
				{ src: 'case/gwm-tracking.jpg', caption: '운송 추적 목록 — 운송사가 올린 컨테이너 상태' },
				{ src: 'case/gwm-delivery.jpg', caption: '납품서 팝업 — 출고한 팔레트로 만든 Delivery Note' }
			]
		}
	},
	{
		slug: 'airbike',
		title: '에어바이크',
		date: '2024.08',
		category: '자전거 라이딩 플랫폼',
		format: '반응형',
		stack: 'Vue.js',
		point: '운영 중인 라이딩 플랫폼의 UI/UX를 다시 정리하고 Vue.js로 프론트를 개발했습니다.',
		roles: ['UI/UX 재정리', '화면 구현', 'Vue.js 개발'],
		tags: ['demo', 'dev', 'responsive'],
		thumb: 'img/airbike.jpg',
		demo: 'airbike/#/',
		fullShot: 'img/full/airbike.jpg',
		description: '자전거 라이딩 플랫폼입니다. Vue.js로 개발된 프로젝트로, 서비스의 UI/UX를 다시 정리하고 프론트 개발을 맡았습니다.',
		caseStudy: {
			flow: {
				steps: [
					'회원(rider@example.com)으로 로그인해 상품을 찾고, 상세에서 일정과 후기를 봅니다',
					'출발일 달력에서 날짜를 고르고 예약서를 작성해 결제합니다 — 실제 결제 없이 결제 완료로 처리됩니다',
					'로컬라이더(local@example.com)로 다시 로그인해 관리자의 예약 관리에서 방금 들어온 예약을 승인합니다',
					'회원 화면의 내 예약에서 상태가 예약완료로 바뀐 것을 확인합니다'
				],
				links: [{ label: '에어바이크 열기', href: 'airbike/#/' }],
				note: '체험 계정 비밀번호는 모두 demo1234이고, 로그인 화면의 버튼으로 자동 입력됩니다. 관리자(admin@example.com)로는 상품 · 예약 · 회원 · 게시판 관리 화면을 볼 수 있습니다. 화면 속 데이터는 모두 가상이며, 남긴 데이터는 지금 쓰는 브라우저에만 저장됩니다.'
			}
		}
	},
	{
		slug: 'bs-uhak',
		title: 'BS유학',
		date: '2023.05',
		category: '어학연수 플랫폼',
		format: '반응형',
		stack: 'Next.js',
		point: '어학연수 플랫폼을 UI/UX 디자인부터 Next.js 프론트 개발까지 맡았습니다.',
		roles: ['UI/UX 디자인', '화면 구현', 'Next.js 개발'],
		tags: ['demo', 'dev', 'responsive'],
		thumb: 'img/bs_uhak.jpg',
		demo: 'bs-uhak/',
		demoView: 'mo', // 원래 모바일 웹 (PC 에선 가운데 좁은 칸)
		description: '어학연수 플랫폼 프로젝트입니다. Next.js로 개발했고, UI/UX 디자인부터 프론트 개발까지 맡았습니다.',
		caseStudy: {
			flow: {
				steps: [
					'상품 목록 · 카테고리 · 검색에서 상품을 골라 상세를 보고 찜합니다',
					'회원(user@example.com)으로 로그인한 뒤 구매하기에서 옵션과 결제 방식을 골라 주문합니다 — 카드결제는 실제 결제 없이 완료로 처리됩니다',
					'주문 내역과 찜 목록을 확인하고, 커뮤니티에서 글을 보고 댓글 · 좋아요를 남깁니다',
					'관리자(admin@example.com)로 로그인해 회원 관리 · 주문 관리에서 방금 낸 주문을 확인합니다'
				],
				links: [
					{ label: 'BS유학 열기', href: 'bs-uhak/' },
					{ label: '체험 계정으로 로그인', href: 'bs-uhak/login/old/' }
				],
				note: '체험 계정 비밀번호는 모두 demo1234이고, 로그인 화면(이메일 / ID로 로그인)의 버튼으로 자동 입력됩니다. 무통장입금 안내 계좌는 가린 번호입니다. 화면 속 데이터는 모두 가상이며, 남긴 데이터는 지금 쓰는 브라우저에만 저장됩니다.'
			}
		}
	},
	{
		slug: 'woojoo',
		title: 'Woojoo',
		date: '2023.03',
		category: '유학원 프로그램 소개',
		format: '반응형',
		stack: 'Next.js',
		point: '유학원 프로그램 소개 사이트 전체를 디자인하고 Next.js로 개발했습니다.',
		roles: ['전체 디자인', 'Next.js 개발'],
		tags: ['demo', 'dev', 'responsive'],
		thumb: 'img/woojoo.jpg',
		demo: 'woojoo/',
		description: '유학원의 프로그램을 소개하는 사이트입니다. Next.js로 개발했고, 사이트 전체의 디자인과 프론트 개발을 맡았습니다.',
		caseStudy: {
			flow: {
				steps: [
					'메인에서 프로그램 카드를 눌러 프로그램 상세를 봅니다',
					'오른쪽 상담예약에서 상담 신청서를 작성해 제출합니다',
					'푸터의 관리자 페이지에서 체험 계정(demo / demo1234)으로 로그인합니다 — 자동 입력 버튼이 있습니다',
					'상담신청 목록 맨 위의 방금 낸 신청을 열어 진행 상태를 바꾸고 관리자 메모를 남깁니다'
				],
				links: [
					{ label: 'Woojoo 열기', href: 'woojoo/' },
					{ label: '관리자 로그인', href: 'woojoo/login/' }
				],
				note: '프로그램 · 상담 내용은 모두 가상 데이터이고, 남긴 데이터는 지금 쓰는 브라우저에만 저장됩니다. 관리자 화면에서는 관리자 계정 · 시스템 코드 관리와 계정설정도 해 볼 수 있습니다.'
			}
		}
	},
	{
		slug: 'stx-engine',
		title: 'STX Engine 정비시스템',
		date: '2023.02',
		category: '국가과제 · 관리자',
		format: 'PC',
		point: '종이 문서로 하던 엔진 정비 기록을 웹 관리 화면으로 옮겼습니다. 창원 STX엔진에 7개월 상주했습니다.',
		roles: ['전체 디자인', '화면 구현', '7개월 상주'],
		tags: ['demo', 'admin'],
		thumb: 'img/stx.jpg',
		demo: 'stxadmin/index.html',
		description: 'STX엔진의 기존 아날로그식 문서 처리 방식을 대체하고자 발주된 프로젝트입니다. 국가과제로 선정되어 창원에 있는 STX엔진에 7개월가량 상주하며 진행했고, 전체 디자인과 화면 구현을 맡았습니다.',
		caseStudy: {
			background: [
				'엔진 정비(오버홀) 과정에서 오가는 입고·이력·품질 문서를 종이로 관리하던 것을 웹 시스템으로 옮기는 프로젝트였습니다.',
				'국가과제로 선정되어, 현장과 바로 소통할 수 있도록 창원의 STX엔진에 7개월가량 상주하며 진행했습니다.'
			],
			did: [
				'관리자 화면 전체의 UI 디자인',
				'모든 화면 구현 (HTML · CSS · jQuery)',
				'입고정보 · 이력관리 · 품질문서 · 긴급일정 · 소요율 집계 화면 구성'
			],
			flow: {
				steps: [
					'입고정보 조회에서 기종 · 함명 · 입고일로 검색합니다',
					'행을 눌러 상세를 보고, 변경 화면에서 고쳐 저장하면 목록에 바로 반영됩니다',
					'이력관리에서 엔진을 골라 영업 · 생산 · 품질 정보와 성적서를 확인합니다',
					'소요율 집계에서 품번별 평균 소요율 차트를 봅니다'
				],
				links: [
					{ label: '관리자 메인', href: 'stxadmin/index.html' },
					{ label: '입고정보 조회', href: 'stxadmin/display/wh_view.html' },
					{ label: '이력관리', href: 'stxadmin/display/record.html' }
				],
				note: '화면 속 함명 · 인명 · 수치는 모두 가상 데이터입니다. 바꾼 내용은 이 브라우저에만 저장되고, 왼쪽 아래 [초기화]로 되돌릴 수 있습니다.'
			},
			shots: [
				{ src: 'case/stx-main.jpg', caption: '메인 — 즐겨찾기 · 공지 · 긴급일정 · 최근 입고 현황' },
				{ src: 'case/stx-wh-view.jpg', caption: '입고정보 조회 — 검색 · 진행 단계 · 페이징' },
				{ src: 'case/stx-record.jpg', caption: '이력관리 — 엔진별 영업 · 생산 · 품질 정보' },
				{ src: 'case/stx-quality.jpg', caption: '소요율 집계 — 품번별 평균 소요율' }
			]
		}
	},
	{
		slug: 'cielpia',
		title: 'Cielpia',
		date: '2022.05',
		category: '유아 · 부모 강의 플랫폼',
		format: '반응형',
		point: '유치원생과 부모를 위한 강의 플랫폼입니다. 클라이언트 디자이너 시안에 피드백하며 전체 화면을 구현했습니다.',
		roles: ['시안 피드백', '전체 화면 구현'],
		tags: ['demo', 'responsive'],
		thumb: 'img/ciel.jpg',
		demo: 'cielpia/main/pure_main.html',
		description: '유치원생과 부모님을 대상으로 여러 강의를 제공하는 플랫폼형 사이트입니다. 클라이언트 측에 디자이너가 있어, 전달받은 시안에 대한 피드백과 전체 화면 구현을 맡았습니다.'
	},
	{
		slug: 'vipevent',
		title: 'VIPEVENT 투어',
		date: '2021.12',
		category: '해외 박람회 전문 여행사',
		format: '반응형',
		point: 'TourOffice 반응형 기본형을 해외 박람회 전문 사이트로 맞춤 개발하고, 이후 유지보수도 맡았습니다.',
		roles: ['맞춤 개발', '화면 구현', '유지보수'],
		tags: ['responsive'],
		thumb: 'img/vipevent.jpg',
		fullShot: 'img/full/vipevent.jpg',
		description: '해외 박람회를 전문으로 하는 여행사 사이트입니다. TourOffice 반응형 기본형을 바탕으로, 박람회를 전문으로 하려는 클라이언트의 요구를 반영해 개발했고 이후 유지보수를 맡았습니다.'
	},
	{
		slug: 'athometrip',
		title: 'AthomeTrip',
		date: '2021.09',
		category: '미국 전문 여행사 리뉴얼',
		format: '반응형',
		point: '클라이언트 디자이너와 시안을 정한 뒤, 화면 구현은 혼자 끝까지 진행했습니다.',
		roles: ['디자이너 협업', '화면 구현 단독'],
		tags: ['demo', 'responsive'],
		thumb: 'img/athome.jpg',
		demo: 'athome/main/pure_main.html',
		description: '미국 전문 여행사 사이트의 리뉴얼 프로젝트입니다. 클라이언트 측 디자이너와 협업해 시안을 결정한 뒤, 화면 구현은 단독으로 진행했습니다.'
	},
	{
		slug: 'hidden-cliff',
		title: 'Hidden Cliff',
		date: '2021.05',
		category: '제주 호텔 공식 · 예약 사이트',
		format: '적응형',
		point: '호텔 공식 사이트의 메인 · 상세를 리뉴얼하고, 오픈 후 배너와 유지보수를 맡았습니다.',
		roles: ['리뉴얼 구현', '배너 제작', '유지보수'],
		tags: ['adaptive'],
		thumb: 'img/hiddencliff.jpg',
		fullShot: 'img/full/hidden-cliff.jpg',
		description: '제주도에 있는 호텔의 공식 · 예약 사이트입니다. 메인과 상세 페이지 리뉴얼 작업을 했고, 완료 후 배너와 유지보수 일체를 맡았습니다.'
	},
	{
		slug: 'rothem',
		title: '로뎀투어',
		date: '2021.05',
		category: '성지순례 전문 여행사',
		format: '적응형',
		point: '운영 중인 사이트의 전체 레이아웃을 리뉴얼하고, 이후 유지보수를 맡았습니다.',
		roles: ['레이아웃 리뉴얼', '화면 구현', '유지보수'],
		tags: ['demo', 'adaptive'],
		thumb: 'img/rothem.jpg',
		demo: 'rothem/main/pure_main.html',
		description: '해외 성지순례 전문 여행사 사이트입니다. 서비스 중인 사이트의 전반적인 레이아웃 리뉴얼 구현과 그 후 유지보수를 맡았습니다.'
	},
	{
		slug: 'treksta',
		title: 'Treksta',
		date: '2021.02',
		category: '아웃도어 브랜드 쇼핑몰',
		format: '적응형',
		point: '메인 · 상세를 리뉴얼하며 프론트 기능을 개발하고, 이벤트 페이지 제작까지 이어서 맡았습니다.',
		roles: ['리뉴얼', '프론트 기능 개발', '이벤트 페이지'],
		tags: ['adaptive'],
		thumb: 'img/treksta.jpg',
		fullShot: 'img/full/treksta.jpg',
		description: '아웃도어 브랜드의 공식 쇼핑몰입니다. 메인과 상세 페이지 리뉴얼, 프론트 기능 개발을 했고, 이후 배너와 이벤트 페이지 제작 등 유지보수를 맡았습니다.'
	},
	{
		slug: 'touroffice-tms',
		title: 'TourOffice TMS',
		date: '2021.01',
		category: '여행사 운영자용 관리자',
		format: 'PC',
		point: '여행사 운영자가 쓰는 예약관리 시스템을 리뉴얼했습니다. 예약 처리 흐름을 Try it 으로 직접 해 볼 수 있습니다.',
		roles: ['리뉴얼 디자인', '화면 구현'],
		tags: ['demo', 'admin'],
		thumb: 'img/toadmin.jpg',
		demo: 'toadmin/main/pure_main.html',
		description: 'TourOffice의 여행관리 시스템(TMS)으로, 업체와 계약한 여행사 운영자 전용 관리자(Admin) 페이지입니다. 리뉴얼 디자인과 화면 구현을 맡았습니다.',
		caseStudy: {
			background: [
				'TourOffice는 여행사용 홈페이지 솔루션이고, TMS는 그 솔루션을 쓰는 여행사 운영자가 상품 · 예약 · 회원을 관리하는 관리자 시스템입니다.',
				'기존 관리자 화면을 리뉴얼하는 프로젝트로, 디자인 리뉴얼과 화면 구현을 맡았습니다.'
			],
			did: [
				'관리자 화면 리뉴얼 디자인',
				'대시보드 · 예약관리 등 관리자 화면 구현'
			],
			flow: {
				steps: [
					'TourOffice 고객 화면에서 상품을 고르고 출발일 · 인원을 정해 예약합니다',
					'TMS 예약관리 맨 위에 새 예약이 \'예약접수\'로 들어옵니다',
					'예약 상세 창에서 예약확정 · 입금 처리 · 담당자 배정을 합니다',
					'고객 예약조회에서 바뀐 상태와 남은 금액을 확인합니다'
				],
				links: [
					{ label: '고객 화면에서 예약', href: 'touroffice/main/pure_main.html' },
					{ label: 'TMS 예약관리', href: 'toadmin/main/good_res.html' },
					{ label: '고객 예약조회', href: 'touroffice/mypage/res_check.html' }
				],
				note: '화면 속 예약자 · 연락처 · 금액은 모두 가상 데이터입니다. 고객 화면과 관리자 화면을 다른 탭으로 열어 두면, 예약하는 즉시 관리자 목록이 갱신됩니다.'
			},
			shots: [
				{ src: 'case/to-detail.jpg', caption: '고객 화면 — 출발일 · 인원 선택과 금액 계산' },
				{ src: 'case/tms-list.jpg', caption: 'TMS 예약관리 — 검색 · 상태 · 미납액' },
				{ src: 'case/tms-edit.jpg', caption: '예약 상세 — 상태 변경 · 입금 처리 · 메모' },
				{ src: 'case/tms-dashboard.jpg', caption: 'TMS 대시보드 — 상담 기록 · 출발 일정' }
			]
		}
	},
	{
		slug: 'tourboss',
		title: '여행대장',
		date: '2020.10',
		category: '국내여행 전문 여행사',
		format: '적응형',
		point: '메인 · 상세 화면을 구현하고, 오픈 후 추가 기능 개발 등 프론트 유지보수를 맡았습니다.',
		roles: ['화면 구현', '추가 기능 개발', '유지보수'],
		tags: ['adaptive'],
		thumb: 'img/tourboss.jpg',
		fullShot: 'img/full/tourboss.jpg',
		description: '국내여행 전문 여행사 사이트입니다. 메인과 상세 페이지 화면 구현을 진행했고, 완료 후 추가 기능 개발 등 프론트 유지보수를 맡았습니다.'
	},
	{
		slug: 'touroffice',
		title: 'TourOffice 기본형',
		date: '2020.08',
		category: '여행사 홈페이지 솔루션',
		format: '반응형',
		point: '여행사 솔루션 기본형을 반응형으로 리뉴얼하며 디자인과 화면 구현을 모두 맡았습니다.',
		roles: ['전체 디자인', '반응형 구현'],
		tags: ['demo', 'responsive'],
		thumb: 'img/touroffice.jpg',
		demo: 'touroffice/main/pure_main.html',
		description: 'TourOffice 솔루션의 기본형을 반응형으로 리뉴얼한 프로젝트입니다. 전체 디자인과 화면 구현을 맡았습니다. Try it 에서는 상품 목록 · 상세 · 예약을 해 보고, 그 예약을 TourOffice TMS 관리자 화면에서 처리할 수 있습니다.'
	},
	{
		slug: 'monami',
		title: 'Monami France',
		date: '2020.06',
		category: '프랑스 현지투어 여행사',
		format: '적응형',
		point: '디자이너 시안에 피드백하며 화면을 구현하고, 서비스 오픈 후 유지보수까지 맡았습니다.',
		roles: ['시안 피드백', '화면 구현', '유지보수'],
		tags: ['demo', 'adaptive'],
		thumb: 'img/monami.jpg',
		demo: 'monami/main/pure_main.html',
		description: '프랑스 전문 여행사 사이트입니다. 클라이언트 측 디자이너의 시안을 받아 피드백과 화면 구현을 진행했고, 서비스 시작 후 유지보수도 맡았습니다.'
	},
	{
		slug: 'songdo-cablecar',
		title: '부산 송도케이블카',
		date: '2020.04',
		category: '케이블카 공식 사이트',
		format: '반응형',
		point: '부산 송도 케이블카 공식 사이트의 배너를 디자인하고 구현했습니다.',
		roles: ['배너 디자인', '화면 구현'],
		tags: ['responsive'],
		thumb: 'img/songdo.jpg',
		fullShot: 'img/full/songdo-cablecar.jpg',
		description: '부산 송도에 있는 케이블카의 공식 사이트입니다. 배너 디자인과 구현을 맡았습니다.'
	},
	{
		slug: 'mycultureis',
		title: 'MyCultureis',
		date: '2020.03',
		category: '원데이 클래스 예약',
		format: '반응형',
		point: '세계 요리부터 한국 전통문화까지, 클래스 예약 사이트의 레이아웃을 디자인하고 구현했습니다.',
		roles: ['레이아웃 디자인', '화면 구현', '유지보수'],
		tags: ['demo', 'responsive'],
		thumb: 'img/myculture.jpg',
		demo: 'myculture/main/pure_main.html',
		description: '세계 각국 요리부터 한국 전통문화까지 클래스를 예약하는 사이트입니다. 레이아웃 디자인과 화면 구현에 참여해 완성했고, 유지보수까지 맡았습니다.'
	},
	{
		slug: 'ryokanclub',
		title: '료칸클럽',
		date: '2020.03',
		category: '일본 료칸 여행사',
		format: '반응형',
		point: '이전 작업자의 작업을 이어받아 전체 화면 구현을 마무리하고, 이후 유지보수를 맡았습니다.',
		roles: ['작업 인수', '화면 구현', '유지보수'],
		tags: ['responsive'],
		thumb: 'img/ryokan.jpg',
		fullShot: 'img/full/ryokanclub.jpg',
		description: '일본 료칸 여행 전문 여행사 사이트입니다. 이전 작업자의 작업을 이어받아 전반적인 화면 구현을 맡았고, 완료 후 유지보수도 맡았습니다.'
	}
];

export const findProject = (slug: string | undefined) => projects.find((p) => p.slug === slug);
export const countBy = (key: FilterKey | 'all') => (key === 'all' ? projects.length : projects.filter((p) => p.tags.includes(key)).length);
export const metaLine = (p: Project) => [p.category, p.format, p.stack].filter(Boolean).join(' · ');
/** 상세 페이지 '형태' 칸 */
export const formatLabel = (p: Project) => {
	if (p.format === 'PC') return 'PC 전용';
	if (p.format === '반응형' || p.format === '적응형') return `${p.format} 웹`;
	if (p.format === '데스크톱 앱') return 'Windows 데스크톱 앱';
	return p.download ? '웹 · 데스크톱 앱 창' : '웹앱 (PWA)'; // exe 앱 창이 있는 건 WHOSCOFFEE, 없는 건 홈 화면 설치형(MOYEO)
};
