// 여행 정보 수정: 여행과 항목 읽기 (preview, PATCH 공통)
import "server-only";
import { db } from "@/lib/supabase";
import type { EditItem, EditTrip } from "@/lib/trip-edit";

export type EditSource = { trip: EditTrip; items: EditItem[] };

/** 이 기기의 삭제하지 않은 여행과 그 항목 전부(삭제한 항목 포함). 없으면 null */
export async function loadForEdit(deviceId: string, tripId: string): Promise<EditSource | null> {
  const { data: t, error } = await db()
    .from("trips")
    .select("device_id, title, title_edited, country, bali, depart_date, return_date, companion, styles")
    .eq("trip_id", tripId)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  if (!t || t.device_id !== deviceId) return null;

  const { data: rows, error: itemsErr } = await db()
    .from("items")
    .select("item_id, source, evidence_id, days_before, checked, deleted_at, removed_by_condition")
    .eq("trip_id", tripId);
  if (itemsErr) throw itemsErr;

  const { device_id: _d, ...trip } = t;
  return {
    trip: trip as EditTrip,
    items: rows.map((r) => ({
      item_id: r.item_id,
      source: r.source,
      evidence_id: r.evidence_id,
      days_before: r.days_before,
      checked: r.checked,
      deleted: !!r.deleted_at,
      removed_by_condition: r.removed_by_condition,
    })),
  };
}
