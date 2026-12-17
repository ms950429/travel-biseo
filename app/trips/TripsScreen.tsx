"use client";

// S-11 여행 리스트 (기능명세서 F-11, 4장 21번 / 와이어프레임 S11-trips, S11-edit)
// 고른 탭은 주소(?tab=ended)에 남겨, 지난 여행을 열었다가 뒤로 오면 같은 탭이 보이게 한다.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog, EmptyState, Notice, Segment, TripRow } from "@/components/ds";
import { LoadFailed } from "@/components/screen/LoadFailed";
import { BackButton, TopBar } from "@/components/screen/TopBar";
import { api } from "@/lib/api";
import { goBack } from "@/lib/back";
import { ddayBadge, formatRange } from "@/lib/dates";
import { track } from "@/lib/ga";
import { createTripPath } from "@/lib/navigation";
import type { TripListData, TripListRow } from "@/lib/types";
import s from "./trips.module.css";

type Tab = "live" | "ended";
type Lists = { today: string; live: TripListRow[]; ended: TripListRow[] };

export default function TripsScreen({ initialTab }: { initialTab: Tab }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(initialTab);
  const [lists, setLists] = useState<Lists | null>(null);
  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState<TripListRow | null>(null); // 삭제 확인 중인 여행
  const [failed, setFailed] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const deleting = useRef(false);

  useEffect(() => {
    Promise.all([api<TripListData>("/api/trips?tab=live"), api<TripListData>("/api/trips?tab=ended")]).then(
      ([live, ended]) => setLists({ today: live.today, live: live.trips, ended: ended.trips }),
      (e) => {
        console.error("[trips]", e);
        setLoadFailed(true);
      },
    );
  }, []);

  const changeTab = (t: Tab) => {
    setTab(t);
    router.replace(t === "ended" ? "/trips?tab=ended" : "/trips", { scroll: false });
  };

  const remove = async () => {
    if (!target || deleting.current) return;
    deleting.current = true;
    const trip = target;
    setTarget(null);
    try {
      const r = await api<{ trip_id: string; trip_status: Tab }>(`/api/trips/${trip.trip_id}`, { method: "DELETE" });
      track("trip_delete", { trip_id: trip.trip_id, trip_status: r.trip_status });
      setFailed(false);
      setLists((l) => l && { ...l, live: l.live.filter((t) => t.trip_id !== trip.trip_id), ended: l.ended.filter((t) => t.trip_id !== trip.trip_id) });
    } catch (e) {
      console.error("[trips delete]", e);
      setFailed(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      deleting.current = false;
    }
  };

  const rows = lists ? lists[tab] : [];
  const sub = (t: TripListRow) => {
    const parts = [formatRange(t.depart_date, t.return_date)];
    if (tab === "live" && lists) parts.push(ddayBadge(t.depart_date, lists.today));
    parts.push(`${t.done_count}/${t.item_count} 완료`);
    return parts.map((p, i) => (
      <span key={i}>
        {i ? " · " : null}
        <span className="nw">{p}</span>
      </span>
    ));
  };

  return (
    <main className={s.screen}>
      <div className={s.inner}>
        <TopBar>
          <BackButton onClick={() => goBack(router, "/home")} />
          <h1 className={s.title}>여행 리스트</h1>
          {editing ? (
            <Button variant="text" onClick={() => setEditing(false)}>
              완료
            </Button>
          ) : rows.length ? (
            <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
              편집
            </Button>
          ) : null}
        </TopBar>

        {failed ? <Notice tone="error" /> : null}
        {loadFailed ? <LoadFailed /> : null}

        {lists ? (
          <>
            <Segment<Tab>
              label="여행 구분"
              value={tab}
              options={[
                { value: "live", label: "진행 중인 여행", count: lists.live.length },
                { value: "ended", label: "지난 여행", count: lists.ended.length },
              ]}
              onChange={changeTab}
            />

            {rows.length ? (
              <div className={s.rows}>
                {rows.map((t) => (
                  <TripRow
                    key={t.trip_id}
                    title={t.title}
                    sub={sub(t)}
                    status={tab}
                    editing={editing}
                    onOpen={() => router.push(`/trips/${t.trip_id}`)}
                    onDelete={() => setTarget(t)}
                  />
                ))}
              </div>
            ) : tab === "live" ? (
              <EmptyState title="진행 중인 여행이 없어요." />
            ) : (
              <EmptyState title="지난 여행이 없어요." text="출발일이 지난 여행은 여기에 모여요." />
            )}

            <div className={s.spacer} />
            {editing ? null : (
              <div className={s.bottom}>
                <Button full icon="plus" onClick={() => router.push(createTripPath())}>
                  새 여행 만들기
                </Button>
                <div className={s.note}>진행 중인 여행은 2개까지 준비할 수 있어요.</div>
              </div>
            )}
          </>
        ) : null}
      </div>

      {target ? (
        <Dialog
          danger
          message={`${target.title} 여행을 목록에서 삭제할까요?`}
          detail="이 여행의 항목도 함께 사라져요."
          cancelLabel="취소"
          confirmLabel="삭제"
          onCancel={() => setTarget(null)}
          onConfirm={remove}
        />
      ) : null}
    </main>
  );
}
