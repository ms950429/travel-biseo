"use client";

// S-04 목록 준비 완료 (기능명세서 F-04·F-05·F-07 / 와이어프레임 S04-ready)
// 뒤로 가기와 "홈으로" 버튼은 모두 /home으로 간다. S-04 자리를 /home으로 바꿔 같은 여행을 다시 만들지 않게 한다.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Character, ChecklistItem, NotificationPrompt } from "@/components/ds";
import { api, ApiError } from "@/lib/api";
import { departLabel, formatKoreanDate, formatMD } from "@/lib/dates";
import { track } from "@/lib/ga";
import { cardState, enableNotifications, formatHour, isIphone, promptState, type PromptState } from "@/lib/notify";
import type { TripDetail } from "@/lib/types";
import { LoadFailed } from "@/components/screen/LoadFailed";
import s from "./ready.module.css";

const GUARD = "__s04";

export default function Ready({ tripId }: { tripId: string }) {
  const router = useRouter();
  const [data, setData] = useState<TripDetail | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [prompt, setPrompt] = useState<PromptState | null>(null);
  const [asking, setAsking] = useState(false);
  const viewSent = useRef(false);

  useEffect(() => {
    api<TripDetail>(`/api/trips/${tripId}`).then(setData, (e) => {
      if (e instanceof ApiError && e.status === 404) router.replace("/home");
      else {
        console.error("[ready]", e);
        setLoadFailed(true);
      }
    });
    promptState().then(setPrompt);
  }, [tripId, router]);

  // 뒤로 가기 → /home: 같은 주소의 기록을 하나 더 쌓고, 그 기록에서 뒤로 오면 /home으로 바꾼다
  useEffect(() => {
    if (!(window.history.state && window.history.state[GUARD])) {
      window.history.pushState({ ...window.history.state, [GUARD]: true }, "", window.location.href);
    }
    const onPop = () => router.replace("/home");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [router]);

  const goHome = () => window.history.back(); // 위 popstate가 /home으로 바꾼다

  // 알림 안내 카드가 보이면 한 번 보낸다
  useEffect(() => {
    if (!data || viewSent.current) return;
    const card = cardState(prompt);
    if (card) {
      viewSent.current = true;
      track("notification_prompt_view", { state: card, screen: "S-04" });
    }
  }, [data, prompt]);

  async function turnOn() {
    if (asking) return;
    setAsking(true);
    let result: "granted" | "denied" | "dismissed" = "dismissed";
    try {
      result = await enableNotifications();
    } catch (e) {
      // 허용은 됐지만 토큰·구독 저장이 실패한 경우. 다음에 열 때 다시 보낸다(개발 설계서 7장)
      console.warn("[notify]", e);
      result = Notification.permission === "granted" ? "granted" : Notification.permission === "denied" ? "denied" : "dismissed";
    }
    track("notification_permission", { result, screen: "S-04" });
    goHome();
  }

  if (!data || prompt === null)
    return (
      <main className={s.screen}>
        {loadFailed ? (
          <div className={s.inner}>
            <LoadFailed />
          </div>
        ) : null}
      </main>
    );

  const { trip, items, today } = data;
  const first = items[0]; // 서버가 권장 날짜 → 근거표 순서로 정렬해 준다
  const firstPast = first && !first.checked && first.rec_date < today;
  const firstToday = first && !first.checked && first.rec_date === today; // 오늘이면 "오늘 할 일" 배지(decisions.md D-036)
  const card = cardState(prompt);

  return (
    <main className={s.screen}>
      <div className={s.inner}>
        <div className={s.top}>
          <Character size={96} src="/images/character_checkmark.png" />
          <h1 className={s.title}>목록이 준비됐어요</h1>
          <p className={s.summary}>
            {trip.title} · {trip.companion} · 준비 항목 {items.length}개
          </p>
        </div>

        {first && (
          <div className={s.first}>
            <div className={s.firstHead}>
              <span className={s.firstLabel}>가장 먼저 할 일</span>
              <span className={s.firstDate}>
                {formatKoreanDate(first.rec_date)} {departLabel(trip.depart_date, first.rec_date)}
              </span>
            </div>
            <ChecklistItem
              mode="preview"
              title={first.name}
              why={first.why}
              custom={first.custom}
              status={firstPast ? "past" : firstToday ? "today" : "upcoming"}
              date={formatMD(first.rec_date)}
            />
          </div>
        )}

        {card && (
          <NotificationPrompt
            state={card}
            iphone={isIphone()}
            time={formatHour(trip.alert_hour)}
            onAction={card === "ios" ? () => router.push("/install?from=card") : turnOn}
          />
        )}

        <div className={s.spacer} />
        <div className={s.bottom}>
          {prompt === "granted" ? (
            <Button full onClick={goHome}>
              홈으로 가기
            </Button>
          ) : (
            <Button variant="text" onClick={goHome}>
              알림 없이 홈으로 가기
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
