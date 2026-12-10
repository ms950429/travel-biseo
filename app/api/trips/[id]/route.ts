// GET /api/trips/:id — 여행 정보와 전체 항목 (S-04, S-06), DELETE — 여행 삭제 (S-11) (개발 설계서 6장)
// 항목 이름·"왜 지금"·링크는 근거표의 최신 값으로 채운다(기능명세서 4장 19번).
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { deviceIdFrom, isUuid, serverError } from "@/lib/server/device";
import { todayKst } from "@/lib/dates";
import { compareItems } from "@/lib/trip";
import { ITEM_COLUMNS, notFound, rpcErrorResponse, toItemRow, type ItemDbRow } from "@/lib/server/items";
import type { TripDetail } from "@/lib/types";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/trips/[id]">) {
  const deviceId = deviceIdFrom(req);
  const { id } = await ctx.params;
  if (!deviceId || !isUuid(id)) return notFound();

  try {
    const { data: trip, error } = await db()
      .from("trips")
      .select("trip_id, device_id, title, country, bali, depart_date, return_date, companion, styles, alert_on, alert_hour")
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
