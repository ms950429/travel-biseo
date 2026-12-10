/* FCM 서비스 워커 (개발 설계서 7장).
 * Firebase 웹 앱 설정은 등록할 때 주소 뒤 쿼리로 받는다(lib/push.ts).
 * 알림은 FCM이 보낸 webpush.notification을 Firebase SDK가 그대로 띄우고,
 * 누르면 webpush.fcm_options.link를 연다. */
importScripts("/firebase/firebase-app-compat.js");
importScripts("/firebase/firebase-messaging-compat.js");

const params = new URL(self.location.href).searchParams;
firebase.initializeApp({
  apiKey: params.get("apiKey"),
  authDomain: params.get("authDomain"),
  projectId: params.get("projectId"),
  messagingSenderId: params.get("messagingSenderId"),
  appId: params.get("appId"),
});
firebase.messaging();

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
