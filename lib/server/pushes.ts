// 매시 알림: 보낼 알림 만들기 (기능명세서 F-07 / 개발 설계서 7장 3~6번)
// DB를 읽지 않는 순수 함수만 둔다. 조회·발송·기록은 app/api/cron/send-pushes에서 한다.
import "server-only";
import { compareItems, evidence } from "@/lib/trip";
import type { ItemDbRow } from "./items";

export type PushTrip = {
  trip_id: string;
  device_id: string;
  title: string;
  depart_date: string;
  created_at: string;
  items: ItemDbRow[]; // 삭제하지 않은 항목
};

export type PushItem = { trip_id: string; item_id: string; kind: "today" | "past" };

export type PlannedPush = {
  push_id: string;
  device_id: string;
  combined: boolean;
  title: string;
  body: string; // 두 줄이면 \n
  trip_ids: string[];
  items: PushItem[];
};

const itemName = (r: ItemDbRow) => (r.evidence_id ? (evidence(r.evidence_id)?.name ?? "") : (r.custom_name ?? ""));

/** "오늘 할 일: 환전 외 5개" / 1개면 "오늘 할 일: 환전" */
function line(label: string, rows: ItemDbRow[]): string {
  const first = itemName(rows[0]);
  return rows.length === 1 ? `${label}: ${first}` : `${label}: ${first} 외 ${rows.length - 1}개`;
}

/**
 * @param trips 대상 여행(삭제 안 함, 알림 켬, 지금 시각, 출발일 ≥ 오늘, 그 기기에 사용 중 구독 있음)
 * @param sentToday 오늘 이미 push_logs에 담긴 여행 id(여행마다 하루 한 번)
 */
export function planPushes(trips: PushTrip[], today: string, sentToday: Set<string>, newId: () => string): PlannedPush[] {
  type Ready = { trip: PushTrip; todayRows: ItemDbRow[]; pastRows: ItemDbRow[] };
  const byDevice = new Map<string, Ready[]>();

  for (const trip of trips) {
    if (sentToday.has(trip.trip_id)) continue;
    const open = trip.items.filter((i) => !i.checked).sort(compareItems);
    const todayRows = open.filter((i) => i.rec_date === today);
    if (!todayRows.length) continue; // 오늘 할 일이 있는 날에만 보낸다(이전 할 일만 남은 날은 보내지 않는다)
    const pastRows = open.filter((i) => i.rec_date < today);
    const list = byDevice.get(trip.device_id) ?? [];
    list.push({ trip, todayRows, pastRows });
    byDevice.set(trip.device_id, list);
  }

  const out: PlannedPush[] = [];
  for (const [device_id, list] of byDevice) {
    list.sort((a, b) => a.trip.depart_date.localeCompare(b.trip.depart_date) || a.trip.created_at.localeCompare(b.trip.created_at));
    const combined = list.length > 1;
    const title = combined ? "오늘 할 일이 있어요" : `[${list[0].trip.title}] 오늘 할 일 ${list[0].todayRows.length}개`;
    const lines = combined
      ? list.map(
          (r) =>
            `[${r.trip.title}] 오늘 할 일 ${r.todayRows.length}개` + (r.pastRows.length ? ` · 이전 할 일 ${r.pastRows.length}개` : ""),
        )
      : [line("오늘 할 일", list[0].todayRows), ...(list[0].pastRows.length ? [line("이전 할 일", list[0].pastRows)] : [])];
    out.push({
      push_id: newId(),
      device_id,
      combined,
      title,
      body: lines.join("\n"),
      trip_ids: list.map((r) => r.trip.trip_id),
      items: list.flatMap((r) => [
        ...r.todayRows.map((i) => ({ trip_id: r.trip.trip_id, item_id: i.item_id, kind: "today" as const })),
        ...r.pastRows.map((i) => ({ trip_id: r.trip.trip_id, item_id: i.item_id, kind: "past" as const })),
      ]),
    });
  }
  return out;
}

/** 알림을 누르면 열 주소: /home?push_id=…&trip_ids=…&combined=0|1 */
export function pushLink(origin: string, p: PlannedPush): string {
  const q = new URLSearchParams({ push_id: p.push_id, trip_ids: p.trip_ids.join(","), combined: p.combined ? "1" : "0" });
  return `${origin}/home?${q.toString()}`;
}
