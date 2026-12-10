// POST /api/trips — 여행 저장 + 맞춤 목록 생성 + 권장 시점 배정 (F-03~F-05, 개발 설계서 6장)
// 진행 중인 여행이 이미 2개면 409.
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { badRequest, deviceIdFrom, serverError } from "@/lib/server/device";
import { diffDays, todayKst, tripDays } from "@/lib/dates";
import { buildItems, defaultTitle, parseTripInput } from "@/lib/trip";

// GET /api/trips?tab=live|ended — 여행 리스트 (S-11, S-03 진행 중인 여행 수 확인)
// live: 삭제 안 함 + 출발일 ≥ 오늘(출발이 가까운 순), ended: 출발일 < 오늘(최근에 출발한 순)
export async function GET(req: NextRequest) {
  const deviceId = deviceIdFrom(req);
  if (!deviceId) return badRequest();
  const tab = req.nextUrl.searchParams.get("tab");
  if (tab !== "live" && tab !== "ended") return badRequest();

  const today = todayKst();
  try {
    let q = db()
      .from("trips")
      .select("trip_id, title, country, depart_date, return_date, alert_on, alert_hour, items(checked, deleted_at)")
      .eq("device_id", deviceId)
      .is("deleted_at", null);
    q = tab === "live" ? q.gte("depart_date", today).order("depart_date") : q.lt("depart_date", today).order("depart_date", { ascending: false });
    const { data, error } = await q;
    if (error) throw error;

    const trips = data.map(({ items, ...t }) => {
      const alive = (items as { checked: boolean; deleted_at: string | null }[]).filter((i) => !i.deleted_at);
      return { ...t, item_count: alive.length, done_count: alive.filter((i) => i.checked).length };
    });
    return NextResponse.json({ today, trips });
  } catch (e) {
    console.error("[api/trips GET]", e);
    return serverError();
  }
}

export async function POST(req: NextRequest) {
  const deviceId = deviceIdFrom(req);
  if (!deviceId) return badRequest();

  const today = todayKst();
  const input = parseTripInput(await req.json().catch(() => null), today);
  if (!input) return badRequest();

  const items = buildItems(input, input.depart_date, today);
  const title = defaultTitle(input.country, input.depart_date);

  const { data, error } = await db().rpc("create_trip", {
    p_device_id: deviceId,
    p_trip: { ...input, title },
    p_items: items,
    p_today: today,
  });
  if (error) {
    if (error.message?.includes("trip_limit")) return NextResponse.json({ error: "trip_limit" }, { status: 409 });
    console.error("[api/trips POST]", error);
    return serverError();
  }

  return NextResponse.json({
    trip_id: data as string,
    // GA4 trip_create 파라미터(기능명세서 6-1)
    item_count: items.length,
    days_to_departure: diffDays(today, input.depart_date),
    trip_days: tripDays(input.depart_date, input.return_date),
  });
}
