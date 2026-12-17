"use client";

// S-10 알림 설정 (기능명세서 F-07, 4장 17·21번 / 디자인 시스템 AlertSettingRow / 와이어프레임 S10-alerts)
// 저장 버튼 없이 바꾸는 즉시 저장하고, 실패하면 바꾸기 전으로 되돌린 뒤 저장 실패 안내를 띄운다.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertSettingRow, EmptyState, Notice, NotificationPrompt } from "@/components/ds";
import { BackButton, TopBar } from "@/components/screen/TopBar";
import { api } from "@/lib/api";
import { goBack } from "@/lib/back";
import { track } from "@/lib/ga";
import { cardState, enableNotifications, isIphone, promptState, type PromptState } from "@/lib/notify";
import { LoadFailed } from "@/components/screen/LoadFailed";
import { PolicyLink } from "@/components/screen/PolicyLink";
import type { TripListData, TripListRow } from "@/lib/types";
import s from "./alerts.module.css";

type Alert = { on: boolean; hour: number };

export default function AlertSettings() {
  const router = useRouter();
  const [trips, setTrips] = useState<TripListRow[] | null>(null);
  const [alerts, setAlerts] = useState<Record<string, Alert>>({});
  const [prompt, setPrompt] = useState<PromptState | null>(null);
  const [failed, setFailed] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const saved = useRef<Record<string, Alert>>({}); // 서버에 저장된 값(실패하면 여기로 되돌린다)
  const viewSent = useRef(false);

  useEffect(() => {
    api<TripListData>("/api/trips?tab=live").then(
      (d) => {
        const init = Object.fromEntries(d.trips.map((t) => [t.trip_id, { on: t.alert_on, hour: t.alert_hour }]));
        saved.current = init;
        setAlerts(init);
        setTrips(d.trips);
      },
      (e) => {
        console.error("[alerts]", e);
        setLoadFailed(true);
      },
    );
    promptState().then(setPrompt);
  }, []);

  const card = cardState(prompt);
  useEffect(() => {
    if (card && !viewSent.current) {
      viewSent.current = true;
      track("notification_prompt_view", { state: card, screen: "S-10" });
    }
  }, [card]);

  async function turnOn() {
    let result: "granted" | "denied" | "dismissed" = "dismissed";
    try {
      result = await enableNotifications();
    } catch (e) {
      console.error("[alerts notify]", e);
    }
    track("notification_permission", { result, screen: "S-10" });
    setPrompt(await promptState());
  }

  async function change(tripId: string, next: Alert) {
    setAlerts((a) => ({ ...a, [tripId]: next }));
    try {
      await api(`/api/trips/${tripId}/alert`, { method: "PATCH", body: { alert_on: next.on, alert_hour: next.hour } });
      saved.current = { ...saved.current, [tripId]: next };
      setFailed(false);
      track("alert_setting_change", { trip_id: tripId, enabled: next.on, hour: next.hour });
    } catch (e) {
      console.error("[alerts save]", e);
      setAlerts((a) => ({ ...a, [tripId]: saved.current[tripId] }));
      setFailed(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  // 권한이 허용일 때만 여행 줄을 바꿀 수 있다(차단·아직 묻지 않음·아이폰 웹이면 잠금)
  const locked = prompt !== "granted";

  return (
    <main className={s.screen}>
      <div className={s.inner}>
        <TopBar>
          <BackButton onClick={() => goBack(router, "/home")} />
          <h1 className={s.title}>알림 설정</h1>
        </TopBar>

        {failed ? <Notice tone="error" /> : null}
        {loadFailed ? <LoadFailed /> : null}

        {trips && prompt ? (
          <>
            {card ? (
              <NotificationPrompt
                state={card}
                iphone={isIphone()}
                onAction={card === "ios" ? () => router.push("/install?from=card") : turnOn}
              />
            ) : null}
            <div>
              {prompt === "granted" || prompt === "blocked" ? (
                <AlertSettingRow kind="permission" permission={prompt === "granted" ? "granted" : "denied"} />
              ) : null}
              {trips.map((t) => {
                const a = alerts[t.trip_id];
                return (
                  <AlertSettingRow
                    key={t.trip_id}
                    trip={t.title}
                    on={a.on}
                    hour={a.hour}
                    locked={locked}
                    onToggle={(on) => change(t.trip_id, { ...a, on })}
                    onHour={(hour) => change(t.trip_id, { ...a, hour })}
                  />
                );
              })}
            </div>
            {trips.length ? null : (
              <EmptyState title="진행 중인 여행이 없어요." text="여행을 만들면 여행마다 알림을 정할 수 있어요." />
            )}
            <div className={s.note}>
              오늘 할 일이 있는 날에만, 여행마다 하루 한 번 보내요.
              <br />
              아직 못 끝낸 이전 할 일도 함께 알려드려요.
              <br />
              시각이 같은 두 여행은 알림 하나로 합쳐요.
              <br />
              출발일이 지난 여행은 알림이 멈춰요.
            </div>
            <div className={s.policy}>
              <PolicyLink />
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}
