"use client";

// S-03 여행 만들기 (기능명세서 F-03, 4장 6·17번 / 와이어프레임 S03-create, S03-limit)
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, CountryChoice, Dialog, Input, Notice, OptionChips } from "@/components/ds";
import { api, ApiError } from "@/lib/api";
import { departError, departRange, formatMD, returnError, returnRange, todayKst } from "@/lib/dates";
import { track } from "@/lib/ga";
import { COMPANIONS, STYLES, type Companion, type Country, type Style } from "@/lib/trip";
import { useMarkHasTrips } from "../../DeviceProvider";
import s from "./create.module.css";

type CreateResult = { trip_id: string; item_count: number; days_to_departure: number; trip_days: number };

/** 기기 기본 달력을 연다(decisions.md D-012). 지원하지 않는 브라우저는 칸을 누르면 저절로 열린다. */
function openPicker(e: MouseEvent<HTMLInputElement>) {
  try {
    e.currentTarget.showPicker?.();
  } catch {
    // 이미 열려 있거나 지원하지 않으면 그대로 둔다
  }
}

export default function CreateTrip() {
  const router = useRouter();
  const markHasTrips = useMarkHasTrips();
  const [today] = useState(todayKst);

  const [country, setCountry] = useState<Country | null>(null);
  const [bali, setBali] = useState(false);
  const [depart, setDepart] = useState("");
  const [ret, setRet] = useState("");
  const [companion, setCompanion] = useState<Companion | null>(null);
  const [styles, setStyles] = useState<Style[]>([]);

  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [limit, setLimit] = useState(false);
  const submitting = useRef(false);

  // 진행 중인 여행이 이미 2개면 들어오자마자 팝업 (기능명세서 4장 4번)
  useEffect(() => {
    api<{ trips: unknown[] }>("/api/trips?tab=live")
      .then((r) => {
        if (r.trips.length >= 2) setLimit(true);
      })
      .catch(() => {
        // 확인하지 못하면 그대로 두고, 저장할 때 서버가 409로 막는다
      });
  }, []);

  // 날짜 검사: 넣거나 바꿀 때마다. 출발일이 바뀌면 넣어 둔 귀국일도 다시 검사한다(4장 6번)
  const depErr = depart ? departError(depart, today) : null;
  const retErr = depart && ret ? returnError(depart, ret) : null;

  const ready = !!country && !!depart && !!ret && !!companion && !depErr && !retErr;
  const dRange = departRange(today);
  const rRange = depart && !depErr ? returnRange(depart) : { min: dRange.min, max: undefined };

  function back() {
    if (window.history.length > 1) router.back();
    else router.replace("/");
  }

  function closeLimit() {
    track("trip_limit_popup", { action: "close" });
    back();
  }

  function toList() {
    track("trip_limit_popup", { action: "to_list" });
    router.replace("/trips");
  }

  async function submit() {
    if (!ready || submitting.current) return; // 두 번 눌러도 하나만 만든다
    submitting.current = true;
    setSaving(true);
    setFailed(false);
    try {
      const r = await api<CreateResult>("/api/trips", {
        method: "POST",
        body: { country, bali, depart_date: depart, return_date: ret, companion, styles },
      });
      markHasTrips();
      track("trip_create", {
        trip_id: r.trip_id,
        country,
        bali,
        companion,
        styles: styles.join(","),
        days_to_departure: r.days_to_departure,
        trip_days: r.trip_days,
        item_count: r.item_count,
      });
      router.replace(`/trips/${r.trip_id}/ready`);
    } catch (e) {
      submitting.current = false;
      setSaving(false);
      if (e instanceof ApiError && e.status === 409) {
        setLimit(true);
      } else {
        setFailed(true);
        window.scrollTo({ top: 0 });
      }
    }
  }

  return (
    <main className={s.screen}>
      <div className={s.inner}>
        <div className={s.head}>
          <button type="button" aria-label="뒤로" className={s.back} onClick={back}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <h1 className={s.title}>여행 만들기</h1>
        </div>

        {failed && <Notice tone="error" />}

        <CountryChoice
          value={country}
          bali={bali}
          onChange={(c) => {
            setCountry(c as Country);
            if (c !== "인도네시아") setBali(false); // 다른 국가로 바꾸면 발리 선택을 지운다
          }}
          onBaliChange={setBali}
        />

        <div className={s.dates}>
          <div className={s.dateRow}>
            <Input
              label="출발일"
              type="date"
              icon="calendar"
              value={depart}
              min={dRange.min}
              max={dRange.max}
              onChange={setDepart}
              onClick={openPicker}
              state={depErr ? "error" : "default"}
              message={depErr}
            />
            <Input
              label="귀국일"
              type="date"
              icon="calendar"
              value={ret}
              min={rRange.min}
              max={rRange.max}
              onChange={setRet}
              onClick={openPicker}
              state={retErr ? "error" : "default"}
              message={retErr}
            />
          </div>
          <div className={s.dateHelp}>출발일은 내일부터 1년 안, 여행 기간은 90일까지 정할 수 있어요.</div>
        </div>

        <OptionChips label="누구와 가세요?" options={COMPANIONS} value={companion} onChange={(o) => setCompanion(o as Companion)} />

        <OptionChips
          label="어떤 여행인가요?"
          hint="여러 개 고를 수 있어요"
          multiple
          options={STYLES}
          value={styles}
          onChange={(o) => setStyles((cur) => (cur.includes(o as Style) ? cur.filter((x) => x !== o) : [...cur, o as Style]))}
        />

        {country && depart && (
          <div className={s.preview}>
            여행 제목은 <b>{`${country} ${formatMD(depart)}`}</b>로 만들어져요. 나중에 바꿀 수 있어요.
          </div>
        )}

        <Button full disabled={!ready || saving} loading={saving} onClick={submit}>
          {saving ? "목록 만드는 중" : "목록 만들기"}
        </Button>
      </div>

      {limit && (
        <Dialog
          message="진행 중인 여행은 2개까지 준비할 수 있어요."
          detail={"여행 리스트를 정리해 주세요.\n출발일이 지난 여행은 자동으로 빠져요."}
          cancelLabel="닫기"
          confirmLabel="여행 리스트로"
          onCancel={closeLimit}
          onConfirm={toList}
        />
      )}
    </main>
  );
}
