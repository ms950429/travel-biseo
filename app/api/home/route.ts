// GET /api/home — 홈(S-05): 진행 중인 여행과 그 여행의 이전 할 일·오늘 할 일 (기능명세서 F-06, 개발 설계서 5·6장)
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { badRequest, deviceIdFrom, serverError } from "@/lib/server/device";
import { ITEM_COLUMNS, toItemRow, type ItemDbRow } from "@/lib/server/items";
import { todayKst } from "@/lib/dates";
import { compareItems } from "@/lib/trip";
import type { HomeData, HomeTrip } from "@/lib/types";

export async function GET(req: NextRequest) {
  const deviceId = deviceIdFrom(req);
  if (!deviceId) return badRequest();

  try {
    const today = todayKst();
    const { data: trips, error } = await db()
      .from("trips")
      .select(`trip_id, title, country, depart_date, return_date, companion, created_at, items(${ITEM_COLUMNS}, deleted_at)`)
      .eq("device_id", deviceId)
      .is("deleted_at", null)
      .gte("depart_date", today)
      .order("depart_date")
      .order("created_at");
    if (error) throw error;

    const body: HomeData = {
      today,
      trips: trips.map((t): HomeTrip => {
        const items = (t.items as (ItemDbRow & { deleted_at: string | null })[]).filter((i) => !i.deleted_at);
        const open = items.filter((i) => !i.checked);
        const next = open.filter((i) => i.rec_date > today).map((i) => i.rec_date).sort()[0] ?? null;
        return {
          trip_id: t.trip_id,
          title: t.title,
          depart_date: t.depart_date,
          return_date: t.return_date,
          companion: t.companion,
          done: items.length - open.length,
          total: items.length,
          todo: open
            .filter((i) => i.rec_date <= today)
            .sort(compareItems)
            .map((i) => toItemRow(i, t.country)),
          next_date: next,
        };
      }),
    };
    return NextResponse.json(body);
  } catch (e) {
    console.error("[api/home GET]", e);
    return serverError();
  }
}
