/**
 * 페이지를 오갈 때의 스크롤 자리 (Layout 의 ScrollManager 가 적고 읽음)
 * - y: 첫 화면을 떠날 때 보던 자리 → 상세의 '모든 프로젝트'로 돌아오면 그 자리로 (-1 = 없음, 상세로 바로 들어온 경우)
 * - search: 그때 고른 필터(?filter=) → 돌아왔을 때 같은 목록이어야 같은 자리
 */
export const homeSpot = { y: -1, search: '' };

/** 첫 hydrate 가 끝났는지 — 끝난 뒤에 새로 그리는 화면은 주소(?filter=)를 바로 읽어도 미리 그린 HTML 과 어긋나지 않음 */
export const app = { hydrated: false };
