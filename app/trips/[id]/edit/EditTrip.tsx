"use client";

// S-09 여행 정보 수정 (기능명세서 F-09, 4장 2·6·8·17번 / 와이어프레임 S09-edit-trip)
// 저장 전에 바뀌는 내용을 서버(POST /api/trips/:id/preview)가 계산하고, 저장도 같은 계산으로 한다.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, CheckMark, Input, Notice, OptionChips } from "@/components/ds";
import { LoadFailed } from "@/components/screen/LoadFailed";
import { BackButton, TopBar } from "@/components/screen/TopBar";
import { api, ApiError } from "@/lib/api";
import { goBack } from "@/lib/back";
import { departError, departRange, returnError, returnRange, todayKst } from "@/lib/dates";
import { track } from "@/lib/ga";
import { roEuro } from "@/lib/josa";
import { openPicker } from "@/lib/picker";
import { COMPANIONS, STYLES, defaultTitle, type Companion, type Style } from "@/lib/trip";
import type { EditPreview } from "@/lib/trip-edit";
import type { TripDetail, TripInfo } from "@/lib/types";
import s from "./edit.module.css";

const TITLE_MAX = 20;
const chars = (v: string) => [...v];

type SaveResult = { trip_id: string; changed_fields: string[]; date_shift_days: number; items_added: number; items_removed: number };

/** 미리보기 문장 (기능명세서 F-09, decisions.md D-024·D-025) */
function previewLines(p: EditPreview): string[] {
  const lines: string[] = [];
  if (p.changed.includes("depart_date") && p.date_shift_days !== 0) {
    const n = Math.abs(p.date_shift_days);
    const amount = n % 7 === 0 ? `${n / 7}주` : `${n}일`;
    lines.push(`항목 ${p.shifted_count}개의 날짜가 ${amount} ${p.date_shift_days > 0 ? "뒤로" : "앞으로"} 옮겨져요.`);
  }
  if (p.auto_title) lines.push(`여행 제목이 ${p.auto_title}${roEuro(p.auto_title)} 바뀌어요.`);
  const parts = [];
  if (p.items_added) parts.push(`새로 들어오는 항목 ${p.items_added}개`);
  if (p.items_removed) parts.push(`빠지는 항목 ${p.items_removed}개`);
  if (parts.length) lines.push(parts.join(", "));
  return lines;
}

export default function EditTrip({ tripId }: { tripId: string }) {
  const router = useRouter();
  const [today] = useState(todayKst);
  const [orig, setOrig] = useState<TripInfo | null>(null);

  const [title, setTitle] = useState("");
  const [titleTouched, setTitleTouched] = useState(false);
  const [depart, setDepart] = useState("");
  const [ret, setRet] = useState("");
  const [companion, setCompanion] = useState<Companion | null>(null);
  const [styles, setStyles] = useState<Style[]>([]);
  const [bali, setBali] = useState(false);

  const [preview, setPreview] = useState<EditPreview | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const submitting = useRef(false);
  const previewSeq = useRef(0);

  useEffect(() => {
    api<TripDetail>(`/api/trips/${tripId}`).then(
      ({ trip }) => {
        if (trip.ended) return router.replace(`/trips/${tripId}`); // 지난 여행은 고칠 수 없다
        setOrig(trip);
        setTitle(trip.title);
        setDepart(trip.depart_date);
        setRet(trip.return_date);
        setCompanion(trip.companion as Companion);
        setStyles(trip.styles as Style[]);
        setBali(trip.bali);
      },
      (e) => {
        if (e instanceof ApiError && e.status === 404) router.replace("/home");
        else {
          console.error("[edit]", e);
          setLoadFailed(true);
        }
      },
    );
  }, [tripId, router]);

  // 날짜 검사: 바뀐 날짜만. 출발일이 바뀌면 귀국일도 새 출발일 기준으로 다시 검사한다(4장 6번)
  const departChanged = !!orig && depart !== orig.depart_date;
  const returnChanged = !!orig && ret !== orig.return_date;
  const depErr = departChanged ? (depart ? departError(depart, today) : null) : null;
  const retErr = departChanged || returnChanged ? (depart && ret ? returnError(depart, ret) : null) : null;
  const datesOk = !!depart && !!ret && !depErr && !retErr;

  const condChanged =
    !!orig && (companion !== orig.companion || styles.join(",") !== STYLES.filter((x) => orig.styles.includes(x)).join(",") || bali !== orig.bali);
  const sortedStyles = STYLES.filter((x) => styles.includes(x));
  const changed = !!orig && (title.trim() !== orig.title || departChanged || returnChanged || condChanged);
  const canSave = changed && !!title.trim() && datesOk && !saving;

  // 미리보기: 출발일이나 조건이 바뀌었을 때(귀국일만 바꾸면 없음). 귀국일 오류가 있어도 보여준다(TC-S09-06)
  const wantPreview = !!orig && !!depart && !!ret && !depErr && (departChanged || condChanged);
  const body = { title: title.trim(), depart_date: depart, return_date: ret, companion, styles: sortedStyles, bali };
  const bodyKey = JSON.stringify(body);
  useEffect(() => {
    if (!wantPreview || !body.title) {
      setPreview(null);
      return;
    }
    const seq = ++previewSeq.current;
    const t = setTimeout(() => {
      api<EditPreview>(`/api/trips/${tripId}/preview`, { method: "POST", body: JSON.parse(bodyKey) }).then(
        (p) => seq === previewSeq.current && setPreview(p),
        (e) => {
          console.error("[edit preview]", e);
          if (seq === previewSeq.current) setPreview(null);
        },
      );
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantPreview, bodyKey, tripId]);

  function changeDepart(v: string) {
    setDepart(v);
    // 제목을 직접 바꾸지 않았으면 출발일을 따라 바뀐다(일본 1/20 → 일본 1/27)
    if (orig && !orig.title_edited && !titleTouched && v) setTitle(defaultTitle(orig.country, v));
  }

  async function save() {
    if (!canSave || submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setFailed(false);
    try {
      const r = await api<SaveResult>(`/api/trips/${tripId}`, { method: "PATCH", body });
      track("trip_update", {
        trip_id: r.trip_id,
        changed_fields: r.changed_fields.join(","),
        date_shift_days: r.date_shift_days,
        items_added: r.items_added,
        items_removed: r.items_removed,
      });
      goBack(router, `/trips/${tripId}`); // 저장 후 S-06으로
    } catch (e) {
      console.error("[edit save]", e);
      submitting.current = false;
      setSaving(false);
      setFailed(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const lines = preview && wantPreview ? previewLines(preview) : [];
  const dRange = departRange(today);
  const rRange = depart && !depErr ? returnRange(depart) : { min: dRange.min, max: undefined };

  return (
    <main className={s.screen}>
      <div className={s.inner}>
        <TopBar>
          <BackButton onClick={() => goBack(router, `/trips/${tripId}`)} />
          <h1 className={s.title}>여행 정보 수정</h1>
        </TopBar>

        {failed ? <Notice tone="error" /> : null}
        {loadFailed ? <LoadFailed /> : null}

        {orig ? (
          <>
            <Input
              label="여행 제목"
              value={title}
              aux={`${chars(title).length}/${TITLE_MAX}`}
              onChange={(v) => {
                setTitle(chars(v).slice(0, TITLE_MAX).join(""));
                setTitleTouched(true);
              }}
            />

            <div className={s.country}>
              <Input label="국가" value={orig.country} aux="바꿀 수 없어요" state="disabled" />
              {orig.country === "인도네시아" ? (
                <label className="sub-check">
                  <input type="checkbox" className="sr-only" checked={bali} onChange={(e) => setBali(e.target.checked)} />
                  <span className={bali ? "cb on" : "cb"}>{bali ? <CheckMark /> : null}</span>발리에도 가요
                </label>
              ) : null}
            </div>

            <div className={s.dateRow}>
              <Input
                label="출발일"
                type="date"
                icon="calendar"
                value={depart}
                min={dRange.min}
                max={dRange.max}
                onChange={changeDepart}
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

            <OptionChips label="누구와 가세요?" options={COMPANIONS} value={companion} onChange={(o) => setCompanion(o as Companion)} />
            <OptionChips
              label="어떤 여행인가요?"
              hint="여러 개 고를 수 있어요"
              multiple
              options={STYLES}
              value={styles}
              onChange={(o) => setStyles((cur) => (cur.includes(o as Style) ? cur.filter((x) => x !== o) : [...cur, o as Style]))}
            />

            {lines.length ? (
              <div className={s.preview}>
                <div className={s.previewT}>저장하면 이렇게 바뀌어요</div>
                <div className={s.previewD}>
                  {lines.map((l, i) => (
                    <div key={i}>{l}</div>
                  ))}
                </div>
              </div>
            ) : null}

            <Button full disabled={!canSave} loading={saving} onClick={save}>
              저장하기
            </Button>
          </>
        ) : null}
      </div>
    </main>
  );
}
