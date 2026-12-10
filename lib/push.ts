// 웹 푸시 화면 쪽 (개발 설계서 7장). 브라우저에서만 쓴다.
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getMessaging, getToken, isSupported, type Messaging } from "firebase/messaging";

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};
const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ?? "";

export function isFirebaseConfigured(): boolean {
  return Object.values(firebaseConfig).every(Boolean) && Boolean(vapidKey);
}

function app(): FirebaseApp {
  return getApps()[0] ?? initializeApp(firebaseConfig);
}

/** 이 브라우저에서 웹 푸시를 받을 수 있는지(아이폰 웹 브라우저는 false). */
export async function pushSupported(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return false;
  return isSupported();
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration> {
  const qs = new URLSearchParams(firebaseConfig).toString();
  const reg = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?${qs}`, { scope: "/" });
  await navigator.serviceWorker.ready;
  return reg;
}

let messaging: Messaging | null = null;
export function getMessagingInstance(): Messaging {
  messaging ??= getMessaging(app());
  return messaging;
}

/** 권한이 허용된 상태에서 FCM 토큰을 받는다. */
export async function fetchToken(): Promise<string> {
  const reg = await registerServiceWorker();
  return getToken(getMessagingInstance(), { vapidKey, serviceWorkerRegistration: reg });
}

/**
 * "알림 켜기"를 누른 클릭 안에서 부른다(기능명세서 4장 10번).
 * Notification.requestPermission()을 await 전에 먼저 불러야 아이폰에서도 요청이 뜬다.
 */
export async function requestPermissionAndToken(): Promise<{ permission: NotificationPermission; token?: string }> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return { permission };
  return { permission, token: await fetchToken() };
}
