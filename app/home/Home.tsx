"use client";

// S-05 홈 — 지금 해야 할 일 (기능명세서 F-06, 4장 4·17·20·21번 / 개발 설계서 5장 "화면 쪽 상태")
// 체크한 줄은 화면 상태로만 남기고, 다른 화면에 갔다 오거나 새로고침하면 서버 목록을 다시 받아 빠진다.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ChecklistItem, EmptyState, Header, InAppBanner, Notice, NotificationPrompt, TripCard } from "@/components/ds";
import { LoadFailed } from "@/components/screen/LoadFailed";
import { api } from "@/lib/api";
import { saveCheck } from "@/lib/checks";
import { ddayBadge, diffDays, formatMD, formatMonthDay, formatRange } from "@/lib/dates";
import { track } from "@/lib/ga";
import { createTripPath } from "@/lib/navigation";
import { cardState, enableNotifications, isIphone, promptState, type PromptState } from "@/lib/notify";
import type { HomeData, HomeTrip } from "@/lib/types";
import s from "./home.module.css";

type Counts = { done: number; today: number; past: number };

export default function Home() {
  const router = useRouter();
  const [data, setData] = useState<HomeData | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>({}); // 이번 화면에서 체크한 항목
  const [failed, setFailed] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [prompt, setPrompt] = useState<PromptState | null>(null);
  const saving = useRef(new Set<string>());
  const viewSent = useRef(false);

  // 웹 푸시를 눌러 들어오면(/home?push_id=…&trip_ids=…&combined=0|1) notification_open을 보내고 주소를 /home으로 정리한다
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const pushId = q.get("push_id");
    if (!pushId) return;
    track("notification_open", { push_id: pushId, trip_ids: q.get("trip_ids") ?? "", combined: q.get("combined") === "1" });
    router.replace("/home", { scroll: false });
  }, [router]);

  useEffect(() => {
    api<HomeData>("/api/home").then(setData, (e) => {
      console.error("[home]", e);
      setLoadFailed(true);
    });
    promptState().then(setPrompt);
  }, []);

  const card = data && data.trips.length > 0 ? cardState(prompt) : null;
  useEffect(() => {
    if (card && !viewSent.current) {
      viewSent.current = true;
      track("notification_prompt_view", { state: card, screen: "S-05" });
    }
  }, [card]);

  if (!data)
    return (
      <main className={s.screen}>
        {loadFailed ? (
          <div className={s.inner}>
            <div className={s.body}>
              <LoadFailed />
            </div>
          </div>
        ) : null}
      </main>
    );
  const { today, trips } = data;

  const counts = (t: HomeTrip): Counts => {
    const open = t.todo.filter((i) => !checked[i.item_id]);
    return {
      done: t.done + (t.todo.length - open.length),
      today: open.filter((i) => i.rec_date === today).length,
      past: open.filter((i) => i.rec_date < today).length,
    };
  };
  const byTrip = new Map(trips.map((t) => [t.trip_id, counts(t)]));
  const totalToday = trips.reduce((n, t) => n + byTrip.get(t.trip_id)!.today, 0);
  const totalPast = trips.reduce((n, t) => n + byTrip.get(t.trip_id)!.past, 0);

  // 인앱 배너: 할 일이 있는 여행 하나. 이전 할 일이 있는 여행 먼저, 같으면 출발일이 가까운 여행(trips는 출발일 순)
  const withTodo = trips.filter((t) => byTrip.get(t.trip_id)!.today + byTrip.get(t.trip_id)!.past > 0);
  const bannerTrip = withTodo.find((t) => byTrip.get(t.trip_id)!.past > 0) ?? withTodo[0];

  // 출발 임박 안내: 출발 7일 전부터 출발일까지, 가장 가까운 여행 하나(4장 20번)
  const soon = trips.find((t) => diffDays(today, t.depart_date) <= 7);
  const soonDays = soon ? diffDays(today, soon.depart_date) : 0;

  async function toggle(itemId: string) {
    if (saving.current.has(itemId)) return;
    saving.current.add(itemId);
    const next = !checked[itemId];
    setChecked((c) => ({ ...c, [itemId]: next }));
    try {
      await saveCheck(itemId, next, "home");
      setFailed(false);
    } catch (e) {
      console.warn("[check]", e);
      setChecked((c) => ({ ...c, [itemId]: !next }));
      setFailed(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      saving.current.delete(itemId);
    }
  }

  async function turnOn() {
    let result: "granted" | "denied" | "dismissed" = "dismissed";
    try {
      result = await enableNotifications();
    } catch (e) {
      console.warn("[notify]", e);
      result = Notification.permission === "granted" ? "granted" : Notification.permission === "denied" ? "denied" : "dismissed";
    }
    track("notification_permission", { result, screen: "S-05" });
    setPrompt(await promptState());
  }

  return (
    <main className={s.screen}>
      <div className={s.inner}>
        <Header
          trips={trips.length}
          today={totalToday}
          past={totalPast}
          onTrips={() => router.push("/trips")}
          onSettings={() => router.push("/settings/alerts")}
        />
        <div className={s.body}>
          {failed ? <Notice tone="error" /> : null}

          {trips.length === 0 ? (
            <EmptyState title="진행 중인 여행이 없어요.">
              <Button onClick={() => router.push(createTripPath())}>새 여행 만들기</Button>
            </EmptyState>
          ) : null}

          {bannerTrip ? (
            <InAppBanner
              trip={bannerTrip.title}
              count={byTrip.get(bannerTrip.trip_id)!.today}
              past={byTrip.get(bannerTrip.trip_id)!.past}
              onOpen={() => document.getElementById(`trip-${bannerTrip.trip_id}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
            />
          ) : null}

          {soon ? (
            <Notice title={soonDays === 0 ? `${soon.title} 오늘 출발이에요.` : `${soon.title} 출발까지 ${soonDays}일 남았어요.`}>
              남은 할 일을 확인해 주세요.
            </Notice>
          ) : null}

          {/* 알림 안내 카드는 첫 여행 카드 위에 둔다(decisions.md D-029) */}
          {card ? (
            <NotificationPrompt
              state={card}
              iphone={isIphone()}
              onAction={card === "ios" ? () => router.push("/install?from=card") : turnOn}
            />
          ) : null}

          {trips.map((t) => {
            const c = byTrip.get(t.trip_id)!;
            return (
              <div key={t.trip_id} id={`trip-${t.trip_id}`} className={s.card}>
                <TripCard
                  title={t.title}
                  dates={formatRange(t.depart_date, t.return_date)}
                  companion={t.companion}
                  dday={ddayBadge(t.depart_date, today)}
                  done={c.done}
                  total={t.total}
                  today={c.today}
                  past={c.past}
                  next={t.next_date ? formatMonthDay(t.next_date) : null}
                  onOpen={() => router.push(`/trips/${t.trip_id}`)}
                >
                  {t.todo.length
                    ? t.todo.map((i) => (
                        <ChecklistItem
                          key={i.item_id}
                          title={i.name}
                          why={i.why}
                          custom={i.custom}
                          status={checked[i.item_id] ? "done" : i.rec_date < today ? "past" : "today"}
                          date={formatMD(i.rec_date)}
                          onToggle={() => toggle(i.item_id)}
                          onOpen={() => router.push(`/items/${i.item_id}?from=home`)}
                        />
                      ))
                    : null}
                </TripCard>
              </div>
            );
          })}

        </div>
      </div>
    </main>
  );
}
