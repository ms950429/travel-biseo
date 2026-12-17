"use client";

// S-06 전체 목록 (기능명세서 F-08, 4장 7·11·13·17·21번 / 개발 설계서 5장)
// "남은 것만"에서 체크한 줄은 보기를 바꾸거나 다시 들어올 때까지 자리에 남는다(decisions.md D-014).
// 보기와 접힘 상태는 서비스를 연 동안 기억하고, 항목을 추가한 날짜는 펼친다(decisions.md D-015).
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ChecklistItem, DateGroup, Dialog, EmptyState, Notice, Progress, Segment } from "@/components/ds";
import { BackButton, PencilButton, TopBar } from "@/components/screen/TopBar";
import { api, ApiError } from "@/lib/api";
import { goBack } from "@/lib/back";
import { saveCheck } from "@/lib/checks";
import { addDays, diffDays, formatKoreanDate, formatMD, formatRange } from "@/lib/dates";
import { track } from "@/lib/ga";
import { initialListState, saveListState, type ListView } from "@/lib/list-state";
import type { ItemRow, TripDetail } from "@/lib/types";
import { LoadFailed } from "@/components/screen/LoadFailed";
import s from "./list.module.css";

const VIEWS = [
  { value: "all", label: "전체" },
  { value: "left", label: "남은 것만" },
] as const;

type Group = { date: string; items: ItemRow[] };

export default function TripList({ tripId }: { tripId: string }) {
  const router = useRouter();
  const [data, setData] = useState<TripDetail | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [initial] = useState(() => initialListState(tripId));
  const [view, setView] = useState<ListView>(initial.view);
  const [open, setOpen] = useState<Record<string, boolean>>(initial.open);
  const [keep, setKeep] = useState<Set<string>>(new Set()); // "남은 것만"에서 체크해 자리에 남긴 항목
  const [editing, setEditing] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const saving = useRef(new Set<string>());
  const deleting = useRef(false);

  useEffect(() => {
    api<TripDetail>(`/api/trips/${tripId}`).then(setData, (e) => {
      if (e instanceof ApiError && e.status === 404) router.replace("/home");
      else {
        console.error("[list]", e);
        setLoadFailed(true);
      }
    });
  }, [tripId, router]);

  useEffect(() => {
    saveListState(tripId, view, open);
  }, [tripId, view, open]);

  if (!data)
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
  const ended = trip.ended;

  const fail = () => {
    setFailed(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // 권장 날짜별 묶음(서버가 권장 날짜 → 근거표 순서 → 추가한 순서로 정렬해 준다)
  const groups: Group[] = [];
  for (const i of items) {
    const last = groups[groups.length - 1];
    if (last && last.date === i.rec_date) last.items.push(i);
    else groups.push({ date: i.rec_date, items: [i] });
  }
  const defaultOpen = (g: Group) =>
    ended || (g.date >= today && g.date <= addDays(today, 3)) || (g.date < today && g.items.some((i) => !i.checked));
  const isOpen = (g: Group) => open[g.date] ?? defaultOpen(g);
  const visible = (i: ItemRow) => editing || view === "all" || !i.checked || keep.has(i.item_id);

  const done = items.filter((i) => i.checked).length;
  const toDepart = diffDays(today, trip.depart_date);
  const summary = [
    formatRange(trip.depart_date, trip.return_date),
    trip.companion,
    trip.styles.length ? trip.styles.join(", ") : null,
    ended ? null : toDepart === 0 ? "오늘 출발" : `출발까지 D-${toDepart}`,
  ].filter((x): x is string => !!x);

  function changeView(v: ListView) {
    setView(v);
    setKeep(new Set());
  }

  function toggleGroup(g: Group) {
    const next = !isOpen(g);
    setOpen((o) => ({ ...o, [g.date]: next }));
    track("group_toggle", { trip_id: tripId, group_date: g.date, days_to_departure: diffDays(g.date, trip.depart_date), open: next });
  }

  async function toggleCheck(item: ItemRow) {
    if (ended || saving.current.has(item.item_id)) return;
    saving.current.add(item.item_id);
    const next = !item.checked;
    // 체크로 묶음의 기본 펼침이 바뀌어도(이전 할 일이 다 끝남) 지금 펼친 묶음은 그대로 둔다
    const g = groups.find((x) => x.date === item.rec_date);
    if (g && open[g.date] === undefined) setOpen((o) => ({ ...o, [g.date]: isOpen(g) }));
    const apply = (v: boolean) =>
      setData((d) => d && { ...d, items: d.items.map((i) => (i.item_id === item.item_id ? { ...i, checked: v } : i)) });
    apply(next);
    if (next && view === "left") setKeep((k) => new Set(k).add(item.item_id));
    try {
      await saveCheck(item.item_id, next, "list");
      setFailed(false);
    } catch (e) {
      console.warn("[check]", e);
      apply(!next);
      fail();
    } finally {
      saving.current.delete(item.item_id);
    }
  }

  function startEdit() {
    setSelected(new Set());
    setEditing(true);
  }
  function endEdit() {
    setEditing(false);
    setSelected(new Set());
  }
  function toggleSelect(id: string) {
    setSelected((cur) => {
      const n = new Set(cur);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  async function deleteSelected() {
    if (deleting.current) return;
    deleting.current = true;
    const ids = [...selected];
    setConfirming(false);
    try {
      const r = await api<{ deleted: { item_id: string; trip_id: string; source: string }[] }>("/api/items/delete", {
        method: "POST",
        body: { item_ids: ids },
      });
      for (const d of r.deleted) track("item_delete", { trip_id: d.trip_id, item_id: d.item_id, item_source: d.source, screen: "list_edit" });
      setData((cur) => cur && { ...cur, items: cur.items.filter((i) => !selected.has(i.item_id)) });
      setFailed(false);
      endEdit();
    } catch (e) {
      console.warn("[delete]", e);
      fail();
    } finally {
      deleting.current = false;
    }
  }

  const shownGroups = groups.filter((g) => g.items.some(visible));
  let empty: { title: string; text?: string } | null = null;
  // 지난 여행에는 "항목 추가"가 없어서 첫 줄만 보여준다(4장 21번, decisions.md D-050)
  if (items.length === 0)
    empty = ended ? { title: "목록이 비어 있어요." } : { title: "목록이 비어 있어요.", text: "\"항목 추가\"로 챙길 것을 넣어 주세요." };
  else if (shownGroups.length === 0) empty = { title: "남은 항목이 없어요.", text: "준비할 것을 모두 챙겼어요." };

  return (
    <main className={s.screen}>
      <div className={editing ? `${s.inner} ${s.editing}` : s.inner}>
        {editing ? (
          <div className={s.editHead}>
            <h1 className={s.title}>{selected.size}개 선택됨</h1>
            <Button variant="text" onClick={endEdit}>
              완료
            </Button>
          </div>
        ) : (
          <TopBar>
            <BackButton onClick={() => goBack(router, "/home")} />
            <h1 className={s.title}>{trip.title}</h1>
            {ended ? null : (
              <>
                <Button variant="secondary" size="sm" onClick={startEdit} disabled={items.length === 0}>
                  편집
                </Button>
                <PencilButton onClick={() => router.push(`/trips/${tripId}/edit`)} />
              </>
            )}
          </TopBar>
        )}

        {failed ? <Notice tone="error" /> : null}

        {editing ? null : (
          <>
            <div className={s.summary}>
              <div className={s.sub}>
                {summary.map((part, i) => (
                  <span key={i}>
                    {i ? " · " : null}
                    <span className="nw">{part}</span>
                  </span>
                ))}
              </div>
              <Progress done={done} total={items.length} />
            </div>
            <div className={s.tools}>
              <Segment label="보기" value={view} options={VIEWS} onChange={changeView} />
              {ended ? null : (
                <Button variant="text" icon="plus" onClick={() => router.push(`/trips/${tripId}/items/new`)}>
                  항목 추가
                </Button>
              )}
            </div>
          </>
        )}

        {empty && !editing ? <EmptyState title={empty.title} text={empty.text} /> : null}

        {shownGroups.map((g) => {
          const n = diffDays(g.date, trip.depart_date);
          return (
            <DateGroup
              key={g.date}
              date={formatKoreanDate(g.date)}
              dday={ended ? null : n === 0 ? "당일" : `D-${n}`}
              done={g.items.filter((i) => i.checked).length}
              total={g.items.length}
              today={!ended && g.date === today}
              past={g.date < today}
              open={isOpen(g)}
              onToggle={() => toggleGroup(g)}
            >
              {g.items.filter(visible).map((i) => (
                <ChecklistItem
                  key={i.item_id}
                  title={i.name}
                  why={i.why}
                  custom={i.custom}
                  status={i.checked ? "done" : ended ? "upcoming" : i.rec_date < today ? "past" : i.rec_date === today ? "today" : "upcoming"}
                  date={formatMD(i.rec_date)}
                  mode={editing ? "select" : ended ? "readonly" : "normal"}
                  selected={selected.has(i.item_id)}
                  onSelect={() => toggleSelect(i.item_id)}
                  onToggle={() => toggleCheck(i)}
                  onOpen={() => router.push(`/items/${i.item_id}?from=list`)}
                />
              ))}
            </DateGroup>
          );
        })}
      </div>

      {editing ? (
        <div className={s.editBar}>
          <div className={s.editBarInner}>
            <Button variant="danger" full disabled={selected.size === 0} onClick={() => setConfirming(true)}>
              {selected.size ? `${selected.size}개 삭제` : "삭제"}
            </Button>
          </div>
        </div>
      ) : null}

      {confirming ? (
        <Dialog
          danger
          message={`선택한 항목 ${selected.size}개를 목록에서 삭제할까요?`}
          cancelLabel="취소"
          confirmLabel="삭제"
          onCancel={() => setConfirming(false)}
          onConfirm={deleteSelected}
        />
      ) : null}
    </main>
  );
}
