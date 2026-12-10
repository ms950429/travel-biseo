// 화면 사이 이동 규칙 (개발 설계서 6장 "들어오는 순서"). 브라우저에서만 쓴다.
import { getPlatform, isStandalone } from "./device";

export const SKIP_INSTALL_KEY = "skip_install";

/**
 * "여행 만들기"·"새 여행 만들기"(S-01, S-05, S-11)를 눌렀을 때 갈 주소.
 * 아이폰이고 홈 화면 아이콘으로 연 게 아니며 skip_install이 없으면 S-02(/install), 아니면 S-03(/trips/new).
 */
export function createTripPath(): string {
  let skipped = false;
  try {
    skipped = localStorage.getItem(SKIP_INSTALL_KEY) !== null;
  } catch {
    // 저장소를 못 쓰면 건너뛴 적 없는 것으로 본다
  }
  return getPlatform() === "ios" && !isStandalone() && !skipped ? "/install" : "/trips/new";
}
