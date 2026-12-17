// 알림 권한·구독 (기능명세서 F-07, 4장 10번 / 개발 설계서 7장). 브라우저에서만 쓴다.
import { api } from "./api";
import { getPlatform, isStandalone } from "./device";
import { fetchToken, isFirebaseConfigured, pushSupported, requestPermission } from "./push";

/**
 * 알림 안내 카드 상태. granted면 카드를 두지 않는다.
 * unsupported는 웹 푸시를 받을 수 없는 브라우저(카카오톡 등 앱 안 브라우저)로, Chrome으로 열라는 카드를 둔다(decisions.md D-032).
 */
export type PromptState = "off" | "blocked" | "ios" | "granted" | "unsupported";
export type CardState = Exclude<PromptState, "granted">;

/** 안내 카드를 둘 상태면 그 상태를, 아니면 null */
export function cardState(s: PromptState | null): CardState | null {
  return s && s !== "granted" ? s : null;
}

/** 차단 안내를 아이폰 설정 순서로 보여줄지(홈 화면 아이콘으로 연 아이폰, decisions.md D-031) */
export function isIphone(): boolean {
  return getPlatform() === "ios";
}

export async function promptState(): Promise<PromptState> {
  if (getPlatform() === "ios" && !isStandalone()) return "ios";
  if (!isFirebaseConfigured() || !(await pushSupported())) return "unsupported";
  const p = Notification.permission;
  return p === "granted" ? "granted" : p === "denied" ? "blocked" : "off";
}

/**
 * "알림 켜기"를 누른 클릭 안에서 부른다. 결과는 GA4 notification_permission의 result 값(granted / denied / dismissed)이다.
 * 허용되면 결과를 바로 돌려주고, 토큰 받기와 구독 저장은 뒤에서 이어 한다(decisions.md D-028).
 * 뒤에서 실패해도 다음에 서비스를 열 때 syncSubscription이 다시 저장한다.
 */
export async function enableNotifications(): Promise<"granted" | "denied" | "dismissed"> {
  const permission = await requestPermission();
  if (permission === "granted") {
    void syncSubscription().catch((e) => console.warn("[notify] subscribe", e));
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
