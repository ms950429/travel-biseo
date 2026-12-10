// GET /api/trips/:id — 여행 정보와 전체 항목 (S-04, S-06, 개발 설계서 6장)
// 항목 이름·"왜 지금"·링크는 근거표의 최신 값으로 채운다(기능명세서 4장 19번).
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { deviceIdFrom, isUuid, serverError } from "@/lib/server/device";
import { todayKst } from "@/lib/dates";
import { compareItems, evidence, officialLink, whyText } from "@/lib/trip";
import type { TripDetail } from "@/lib/types";

const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });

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
      .select("item_id, source, evidence_id, custom_name, days_before, rec_date, checked, created_at")
      .eq("trip_id", id)
      .is("deleted_at", null);
    if (itemsError) throw itemsError;

    const today = todayKst();
    const items = rows
      .sort(compareItems)
      .map((r) => {
        const ev = r.evidence_id ? evidence(r.evidence_id) : undefined;
        return {
          item_id: r.item_id,
          custom: r.source === "custom",
          evidence_id: r.evidence_id,
          name: ev ? ev.name : r.custom_name,
          why: ev ? whyText(ev, trip.country) : null,
          link: ev ? officialLink(ev, trip.country) : null,
          days_before: r.days_before,
          rec_date: r.rec_date,
          checked: r.checked,
        };
      });

    const { device_id: _omit, ...rest } = trip;
    const body: TripDetail = { today, trip: { ...rest, ended: today > trip.depart_date }, items };
    return NextResponse.json(body);
  } catch (e) {
    console.error("[api/trips/:id GET]", e);
    return serverError();
  }
}
