"use client";

// S-08 항목 추가 (기능명세서 F-08, 4장 14·17번 / 개발 설계서 5장)
// 날짜 기본값은 없고, 이름(공백만은 안 됨)과 날짜가 모두 있어야 "추가하기"가 켜진다.
// 추가하면 S-06으로 돌아가고, 그 날짜 묶음을 펼친다(decisions.md D-015).
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Notice, OptionChips } from "@/components/ds";
import { LoadFailed } from "@/components/screen/LoadFailed";
import { BackButton, TopBar } from "@/components/screen/TopBar";
import { api, ApiError } from "@/lib/api";
import { goBack } from "@/lib/back";
import { addDays, diffDays, formatMD, formatMonthDay, todayKst } from "@/lib/dates";
import { track } from "@/lib/ga";
import { expandOnReturn } from "@/lib/list-state";
import { openPicker } from "@/lib/picker";
import { CUSTOM_NAME_MAX } from "@/lib/trip";
import type { TripDetail } from "@/lib/types";
import s from "./add.module.css";

type QuickPick = "tomorrow" | "d3" | "packing";
type Trip = { title: string; depart_date: string };

const chars = (v: string) => [...v];

export default function AddItem({ tripId }: { tripId: string }) {
  const router = useRouter();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [quick, setQuick] = useState<QuickPick | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const lock = useRef(false);

  useEffect(() => {
    api<TripDetail>(`/api/trips/${tripId}`).then(
      (d) => {
        if (d.trip.ended) router.replace(`/trips/${tripId}`); // 지난 여행에는 추가할 수 없다
        else setTrip({ title: d.trip.title, depart_date: d.trip.depart_date });
      },
      (e) => {
        if (e instanceof ApiError && e.status === 404) router.replace("/home");
        else {
          console.error("[add]", e);
          setLoadFailed(true);
        }
      },
    );
  }, [tripId, router]);

  // 불러오지 못하면 맨 위에 안내를 둔다(4장 17번, decisions.md D-047)
  if (!trip)
    return (
      <main className={s.screen}>
        {loadFailed ? (
          <div className={s.inner}>
            <TopBar>
              <BackButton kind="close" onClick={() => goBack(router, `/trips/${tripId}`)} />
              <h1 className={s.title}>항목 추가</h1>
            </TopBar>
            <LoadFailed />
          </div>
        ) : null}
      </main>
    );
  const today = todayKst();
  const depart = trip.depart_date;
  const inRange = (d: string) => d >= today && d <= depart;

  // 빠른 선택: 고를 수 있는 범위(오늘~출발일)를 벗어나면 보여주지 않는다
  const picks = (
    [
      ["tomorrow", "내일", addDays(today, 1)],
      ["d3", "출발 3일 전", addDays(depart, -3)],
      ["packing", "짐 싸는 날", addDays(depart, -1)],
    ] as const
  )
    .filter(([, , d]) => inRange(d))
    .map(([key, label, d]) => ({ key, date: d, text: `${label} (${formatMD(d)})` }));

  const trimmed = name.trim();
  const ready = trimmed.length > 0 && inRange(date);
  const close = () => goBack(router, `/trips/${tripId}`);

  async function submit() {
    if (!ready || lock.current) return;
    lock.current = true;
    setSaving(true);
    try {
      const r = await api<{ item_id: string; rec_date: string }>(`/api/trips/${tripId}/items`, {
        method: "POST",
        body: { name: trimmed, date },
      });
      track("item_add", { trip_id: tripId, item_id: r.item_id, days_ahead: diffDays(today, date), quick_pick: quick ?? "none" });
      expandOnReturn(tripId, r.rec_date);
      goBack(router, `/trips/${tripId}`);
    } catch (e) {
      console.warn("[add]", e);
      setFailed(true);
      setSaving(false);
      lock.current = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <main className={s.screen}>
      <div className={s.inner}>
        <TopBar>
          <BackButton kind="close" onClick={close} />
          <h1 className={s.title}>항목 추가</h1>
          <span className={s.tripName}>{trip.title}</span>
        </TopBar>

        {failed ? <Notice tone="error" /> : null}

        <Input
          label="무엇을 챙길까요?"
          value={name}
          onChange={(v) => setName(chars(v).slice(0, CUSTOM_NAME_MAX).join(""))}
          aux={`${chars(name).length}/${CUSTOM_NAME_MAX}`}
        />

        <div className={s.when}>
          <Input
            label="언제 챙길까요?"
            type="date"
            value={date}
            min={today}
            max={depart}
            icon="calendar"
            onChange={(v) => {
              setDate(v);
              setQuick(null);
            }}
            onClick={openPicker}
            message={`오늘부터 출발일(${formatMonthDay(depart)})까지 고를 수 있어요.`}
          />
          {picks.length ? (
            <OptionChips
              label="빠르게 고르기"
              options={picks.map((p) => p.text)}
              value={picks.find((p) => p.key === quick)?.text ?? null}
              onChange={(text) => {
                const p = picks.find((x) => x.text === text)!;
                setDate(p.date);
                setQuick(p.key);
              }}
            />
          ) : null}
        </div>

        <div className={s.info}>
          고른 날 홈과 알림으로 알려드려요.
          <br />
          전체 목록에서도 그 날짜에 보여드려요.
        </div>

        <div className={s.grow} />

        <Button full disabled={!ready || saving} onClick={submit}>
          추가하기
        </Button>
      </div>
    </main>
  );
}
