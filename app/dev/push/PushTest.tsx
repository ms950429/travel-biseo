"use client";

import { useEffect, useState } from "react";
import { onMessage } from "firebase/messaging";
import { getPlatform, isStandalone, type Platform } from "@/lib/device";
import {
  fetchToken,
  getMessagingInstance,
  isFirebaseConfigured,
  pushSupported,
  requestPermissionAndToken,
} from "@/lib/push";

type Env = {
  platform: Platform;
  standalone: boolean;
  supported: boolean;
  permission: NotificationPermission | "unsupported";
  configured: boolean;
};

const box: React.CSSProperties = {
  background: "var(--surface)",
  borderRadius: "var(--r-card)",
  boxShadow: "var(--shadow-1)",
  padding: 14,
  display: "flex",
  flexDirection: "column",
  gap: 8,
};

export default function PushTest() {
  const [env, setEnv] = useState<Env | null>(null);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const add = (line: string) =>
    setLog((l) => [`${new Date().toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul" })}  ${line}`, ...l]);

  useEffect(() => {
    (async () => {
      const supported = await pushSupported();
      const e: Env = {
        platform: getPlatform(),
        standalone: isStandalone(),
        supported,
        permission: "Notification" in window ? Notification.permission : "unsupported",
        configured: isFirebaseConfigured(),
      };
      setEnv(e);
      if (new URLSearchParams(location.search).get("from") === "push") add("알림을 눌러 이 화면이 새로 열렸어요.");
      // 화면이 꺼지고 켜진 때를 남긴다. 화면이 보이는 동안 온 알림은 휴대폰 알림으로 뜨지 않고 아래 "화면이 보일 때 받음"으로 찍힌다.
      document.addEventListener("visibilitychange", () =>
        add(document.visibilityState === "visible" ? "화면이 다시 보여요." : "화면이 가려졌어요(꺼짐·다른 화면)."),
      );
      // 알림을 눌러 이미 열려 있던 이 화면으로 돌아온 경우(Firebase 서비스 워커가 보내는 메시지)
      navigator.serviceWorker?.addEventListener("message", (ev) => {
        if (ev.data?.isFirebaseMessaging && ev.data?.messageType === "notification-clicked")
          add("알림을 눌러 이 화면으로 왔어요.");
      });
      // 이미 허용돼 있으면 열 때마다 토큰을 다시 받는다(개발 설계서 7장).
      if (supported && e.configured && e.permission === "granted") {
        try {
          setToken(await fetchToken());
          add("이미 허용돼 있어서 토큰을 다시 받았어요.");
        } catch (err) {
          add(`토큰 받기 실패: ${(err as Error).message}`);
        }
      }
      if (supported && e.configured) {
        onMessage(getMessagingInstance(), (p) =>
          add(
            `화면이 보일 때 받음(휴대폰 알림은 안 뜸): ${p.notification?.title} / ${p.notification?.body?.replace(/\n/g, " | ")}`,
          ),
        );
      }
    })();
  }, []);

  async function enable() {
    // await 없이 바로 권한 요청을 부른다(클릭 안에서 요청해야 한다).
    const pending = requestPermissionAndToken();
    setBusy(true);
    try {
      const { permission, token } = await pending;
      setEnv((e) => (e ? { ...e, permission } : e));
      add(`권한: ${permission}`);
      if (token) {
        setToken(token);
        add("토큰을 받았어요.");
      }
    } catch (err) {
      add(`실패: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  async function send(variant: "single" | "combined", delaySec: number) {
    add(delaySec ? "발송을 예약하는 중이에요." : "지금 보내요.");
    try {
      const res = await fetch("/api/dev/push-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, variant, delaySec }),
      });
      const json = await res.json();
      if (json.scheduled) add(`예약했어요. ${json.delaySec}초 뒤 서버가 보내요. 지금 화면을 끄거나 홈으로 나가 주세요.`);
      else add(json.ok ? "FCM 발송 성공" : `FCM 발송 실패: ${json.errorCode ?? ""} ${json.message ?? ""}`);
    } catch (err) {
      add(`요청 실패: ${(err as Error).message}`);
    }
  }

  return (
    <main style={{ padding: 16, display: "flex", flexDirection: "column", gap: 14, maxWidth: 480, margin: "0 auto" }}>
      <h1 style={{ fontSize: 20, margin: "8px 0 0" }}>알림 수신 테스트</h1>

      <section style={box}>
        <strong>이 기기</strong>
        {env ? (
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.7 }}>
            <li>platform: {env.platform}</li>
            <li>standalone(홈 화면 아이콘): {String(env.standalone)}</li>
            <li>웹 푸시 지원: {String(env.supported)}</li>
            <li>알림 권한: {env.permission}</li>
            <li>Firebase 설정: {env.configured ? "있음" : "없음 (환경 변수를 확인해 주세요)"}</li>
          </ul>
        ) : (
          <span className="help-t">확인하는 중</span>
        )}
        {env?.platform === "ios" && !env.standalone && (
          <p className="help-t" style={{ margin: 0 }}>
            아이폰은 홈 화면에 추가한 여행비서 아이콘으로 열어야 알림을 받을 수 있어요.
            <br />
            공유 버튼에서 홈 화면에 추가한 뒤 아이콘으로 다시 열어 주세요.
          </p>
        )}
      </section>

      <button
        className="btn btn-primary btn-full"
        disabled={!env?.supported || !env.configured || busy}
        onClick={enable}
      >
        알림 켜기
      </button>

      {token && (
        <section style={box}>
          <strong>FCM 토큰</strong>
          <code style={{ fontSize: 11, wordBreak: "break-all", color: "var(--text-3)" }}>{token}</code>
          <button className="btn btn-secondary btn-sm" onClick={() => navigator.clipboard.writeText(token)}>
            토큰 복사
          </button>
          <button className="btn btn-secondary btn-full" onClick={() => send("single", 0)}>
            지금 보내기
          </button>
          <button className="btn btn-secondary btn-full" onClick={() => send("single", 10)}>
            10초 뒤 보내기 (기본 알림)
          </button>
          <button className="btn btn-secondary btn-full" onClick={() => send("combined", 10)}>
            10초 뒤 보내기 (묶음 알림)
          </button>
        </section>
      )}

      <section style={box}>
        <strong>기록</strong>
        <div style={{ fontSize: 13, lineHeight: 1.6, color: "var(--text-2)" }}>
          {log.length ? log.map((l, i) => <div key={i}>{l}</div>) : <span className="help-t">아직 없어요.</span>}
        </div>
      </section>
    </main>
  );
}
