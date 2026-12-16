/* FCM 서비스 워커 (개발 설계서 7장).
 * Firebase 웹 앱 설정은 등록할 때 주소 뒤 쿼리로 받는다(lib/push.ts).
 * 알림을 띄우고 누르는 일은 이 파일이 직접 한다(decisions.md D-030).
 *   - 알림은 서비스를 화면에 띄워 두고 있을 때에도 띄운다.
 *     Firebase SDK는 이때 알림을 띄우지 않고 화면에 메시지만 넘긴다.
 *   - 알림을 누르면 열려 있는 창을 앞으로 가져와 webpush.fcm_options.link(/home?push_id=…)로 옮긴다. 창이 없으면 새로 연다.
 *     Firebase SDK는 열려 있는 창을 앞으로 가져오기만 하고 주소는 옮기지 않는다.
 * 두 처리는 Firebase SDK보다 먼저 등록해야 SDK의 처리를 막을 수 있어서 맨 위에 둔다.
 * 토큰이 바뀔 때의 처리(pushsubscriptionchange)는 그대로 Firebase SDK가 한다. */

const HOME = "/home";

/** FCM 메시지에서 누르면 열 주소. 서버가 보낸 webpush.fcm_options.link는 메시지 안에서 fcmOptions.link로 온다 */
function linkOf(msg) {
  return (msg && msg.fcmOptions && msg.fcmOptions.link) || (msg && msg.notification && msg.notification.click_action) || HOME;
}

/** 이 서비스 안의 주소만 연다. 아니면 홈 */
function sameOriginUrl(link) {
  try {
    const url = new URL(link, self.location.origin);
    if (url.origin === self.location.origin) return url.href;
  } catch (e) {
    // 잘못된 주소면 홈으로
  }
  return new URL(HOME, self.location.origin).href;
}

self.addEventListener("push", (event) => {
  let msg = null;
  try {
    msg = event.data ? event.data.json() : null;
  } catch (e) {
    msg = null;
  }
  if (!msg || !msg.notification) return; // 알림 내용이 없는 메시지는 Firebase SDK에 맡긴다
  event.stopImmediatePropagation();
  const options = { ...msg.notification, data: { link: linkOf(msg) } };
  event.waitUntil(self.registration.showNotification(msg.notification.title || "", options));
});

self.addEventListener("notificationclick", (event) => {
  const data = event.notification.data || {};
  // 이 파일이 띄운 알림은 data.link에, 고치기 전 Firebase SDK가 띄운 알림은 data.FCM_MSG에 주소가 있다
  const link = data.link || (data.FCM_MSG ? linkOf(data.FCM_MSG) : null);
  if (!link) return;
  event.stopImmediatePropagation();
  event.notification.close();
  event.waitUntil(openFromNotification(sameOriginUrl(link)));
});

async function openFromNotification(url) {
  // 주소를 옮길 수 있는 창은 이 서비스 워커가 맡은 창뿐이다(WindowClient.navigate)
  const windows = await self.clients.matchAll({ type: "window" });
  const win = windows.find((w) => w.focused) || windows.find((w) => w.visibilityState === "visible") || windows[0];
  if (!win) return self.clients.openWindow(url);
  // 창을 앞으로 가져오는 일은 알림을 누른 직후에만 허락되므로 먼저 하고, 그다음 주소를 옮긴다
  try {
    await win.focus();
  } catch (e) {
    console.warn("[sw] focus", e);
  }
  try {
    await win.navigate(url);
  } catch (e) {
    console.warn("[sw] navigate", e);
  }
}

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
