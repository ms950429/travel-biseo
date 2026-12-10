// 기기·실행 환경 판단 (개발 설계서 7장 "화면 쪽").
// 아이폰 판단은 user agent, 홈 화면 아이콘 판단은 navigator.standalone 또는 display-mode: standalone.

export type Platform = "android" | "ios" | "other";

export function getPlatform(ua: string = navigator.userAgent): Platform {
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "other";
}

export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
}
