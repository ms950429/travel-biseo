// 알림 권한·구독 (기능명세서 F-07, 4장 10번 / 개발 설계서 7장). 브라우저에서만 쓴다.
import { api } from "./api";
import { getPlatform, isStandalone } from "./device";
import { fetchToken, isFirebaseConfigured, pushSupported, requestPermissionAndToken } from "./push";

/** 알림 안내 카드 상태. granted면 카드를 두지 않는다. unsupported는 지원 환경(4장 22번) 밖이라 카드를 두지 않는다. */
export type PromptState = "off" | "blocked" | "ios" | "granted" | "unsupported";

export async function promptState(): Promise<PromptState> {
  if (getPlatform() === "ios" && !isStandalone()) return "ios";
  if (!isFirebaseConfigured() || !(await pushSupported())) return "unsupported";
  const p = Notification.permission;
  return p === "granted" ? "granted" : p === "denied" ? "blocked" : "off";
}

/**
 * "알림 켜기"를 누른 클릭 안에서 부른다. 허용되면 토큰을 받아 구독을 저장한다.
 * 결과는 GA4 notification_permission의 result 값(granted / denied / dismissed)이다.
 */
export async function enableNotifications(): Promise<"granted" | "denied" | "dismissed"> {
  const { permission, token } = await requestPermissionAndToken();
  if (permission === "granted") {
    if (token) await api("/api/push/subscribe", { method: "POST", body: { token } });
    return "granted";
  }
  return permission === "denied" ? "denied" : "dismissed";
}

/**
 * 열 때마다 권한을 확인한다(개발 설계서 7장). 허용이면 토큰을 다시 보내고, 차단이면 구독을 해제한다.
 * 실패해도 화면에는 알리지 않는다.
 */
export async function syncSubscription(): Promise<void> {
  if (!isFirebaseConfigured() || !(await pushSupported())) return;
  if (Notification.permission === "granted") {
    const token = await fetchToken();
    if (token) await api("/api/push/subscribe", { method: "POST", body: { token } });
  } else if (Notification.permission === "denied") {
    await api("/api/push/unsubscribe", { method: "POST" });
  }
}

/** 알림 시각 표시: 9 → "오전 9시", 13 → "오후 1시" */
export function formatHour(h: number): string {
  return (h < 12 ? "오전 " : "오후 ") + (h % 12 === 0 ? 12 : h % 12) + "시"; // 디자인 시스템 hourLabel과 같다(0시 → 오전 12시)
}
