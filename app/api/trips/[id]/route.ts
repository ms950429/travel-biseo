// GET /api/trips/:id — 여행 정보와 전체 항목 (S-04, S-06, S-09), PATCH — 여행 정보 수정 (S-09), DELETE — 여행 삭제 (S-11) (개발 설계서 6장)
// 항목 이름·"왜 지금"·링크는 근거표의 최신 값으로 채운다(기능명세서 4장 19번).
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { badRequest, deviceIdFrom, isUuid, serverError } from "@/lib/server/device";
import { todayKst } from "@/lib/dates";
import { compareItems } from "@/lib/trip";
import { ITEM_COLUMNS, endedTrip, notFound, rpcErrorResponse, toItemRow, type ItemDbRow } from "@/lib/server/items";
import { loadForEdit } from "@/lib/server/trip-edit";
import { editDateError, parseEditInput, planEdit } from "@/lib/trip-edit";
import type { TripDetail } from "@/lib/types";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/trips/[id]">) {
  const deviceId = deviceIdFrom(req);
  const { id } = await ctx.params;
  if (!deviceId || !isUuid(id)) return notFound();

  try {
    const { data: trip, error } = await db()
      .from("trips")
      .select("trip_id, device_id, title, title_edited, country, bali, depart_date, return_date, companion, styles, alert_on, alert_hour")
      .eq("trip_id", id)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw error;
    if (!trip || trip.device_id !== deviceId) return notFound();

    const { data: rows, error: itemsError } = await db()
      .from("items")
      .select(ITEM_COLUMNS)
      .eq("trip_id", id)
      .is("deleted_at", null);
    if (itemsError) throw itemsError;

    const today = todayKst();
    const items = (rows as ItemDbRow[]).sort(compareItems).map((r) => toItemRow(r, trip.country));

    const { device_id: _omit, ...rest } = trip;
    const body: TripDetail = { today, trip: { ...rest, ended: today > trip.depart_date }, items };
    return NextResponse.json(body);
  } catch (e) {
    console.error("[api/trips/:id GET]", e);
    return serverError();
  }
}

// 여행 삭제: deleted_at만 채우고 trip_events에 'delete'를 남긴다(supabase delete_trip).
// 진행 중인 여행·지난 여행 모두 지울 수 있다. 응답의 trip_status는 GA4 trip_delete에 쓴다.
export async function DELETE(req: NextRequest, ctx: RouteContext<"/api/trips/[id]">) {
  const deviceId = deviceIdFrom(req);
  const { id } = await ctx.params;
  if (!deviceId || !isUuid(id)) return notFound();

  try {
    const { data, error } = await db().rpc("delete_trip", { p_device_id: deviceId, p_trip_id: id.toLowerCase() });
    const mapped = rpcErrorResponse(error);
    if (mapped) return mapped;
    if (error) throw error;
    const trip_status = todayKst() > (data as string) ? "ended" : "live";
    return NextResponse.json({ trip_id: id.toLowerCase(), trip_status });
  } catch (e) {
    console.error("[api/trips/:id DELETE]", e);
    return serverError();
  }
}

// 여행 정보 수정: 다시 계산(lib/trip-edit.ts)한 결과를 한 번에 저장한다(supabase update_trip).
// 바뀐 날짜만 검사하고(4장 6번), 바뀐 것이 없으면 400. 응답은 GA4 trip_update 파라미터다.
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/trips/[id]">) {
  const deviceId = deviceIdFrom(req);
  const { id } = await ctx.params;
  if (!deviceId || !isUuid(id)) return notFound();
  const tripId = id.toLowerCase();
  try {
    const src = await loadForEdit(deviceId, tripId);
    if (!src) return notFound();
    const today = todayKst();
    if (today > src.trip.depart_date) return endedTrip();
    const input = parseEditInput(await req.json().catch(() => null), src.trip.country);
    if (!input || editDateError(src.trip, input, today)) return badRequest();

    const plan = planEdit(src.trip, src.items, input, today);
    if (!plan.changed.length) return badRequest();

    const { data, error } = await db().rpc("update_trip", {
      p_device_id: deviceId,
      p_trip_id: tripId,
      p_trip: plan.trip,
      p_moves: plan.moves,
      p_remove: plan.remove,
      p_add: plan.add,
      p_event: { changed_fields: plan.changed, date_shift_days: plan.date_shift_days },
      p_today: today,
    });
    const mapped = rpcErrorResponse(error);
    if (mapped) return mapped;
    if (error) throw error;
    const r = data as { items_added: number; items_removed: number };
    return NextResponse.json({
      trip_id: tripId,
      changed_fields: plan.changed,
      date_shift_days: plan.date_shift_days,
      items_added: r.items_added,
      items_removed: r.items_removed,
    });
  } catch (e) {
    console.error("[api/trips/:id PATCH]", e);
    return serverError();
  }
}
