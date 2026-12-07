// 데모: 런타임 환경설정 — 원래는 배포 환경마다 API·사용자 관리 서버 주소를 주입하던 파일.
// 체험판은 서버가 없음 → 주소를 비워 두면 화면이 같은 출처의 <하위 경로>/api/... 로 요청하고,
// 그 요청은 Service Worker(src/demo)가 받아 가짜 응답을 돌려줌.
window.env = {
  APP_BASE_URL: '',
  APP_API_BASE_URL: '',
  APP_UM_BASE_URL: '',
  // sessionStorage 난독화 키(기밀 아님)
  APP_STORAGE_SECRET: 'demo-only',
  USE_AUTH: true,
  // 원격 저장소 버킷 이름(가상)
  REMOTE_BUCKET_NAME: 'demo-bucket',
  // 개발용 토큰 없음 — 체험 계정으로 로그인
  DEV_TOKEN: '',
};
