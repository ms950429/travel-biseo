// GET /api/items/:id — 항목 상세(S-07) / PATCH /api/items/:id — 체크·체크 해제 (개발 설계서 6장)
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { badRequest, deviceIdFrom, isUuid, serverError } from "@/lib/server/device";
import { ITEM_COLUMNS, notFound, rpcErrorResponse, toItemRow, type ItemDbRow } from "@/lib/server/items";
import { todayKst } from "@/lib/dates";
import type { CheckResult, ItemDetail } from "@/lib/types";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/items/[id]">) {
  const deviceId = deviceIdFrom(req);
  const { id } = await ctx.params;
  if (!deviceId || !isUuid(id)) return notFound();

  try {
    const { data: row, error } = await db()
      .from("items")
      .select(`${ITEM_COLUMNS}, trips!inner(trip_id, device_id, title, country, depart_date, deleted_at)`)
      .eq("item_id", id)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw error;
    const trip = row?.trips as unknown as
      | { trip_id: string; device_id: string; title: string; country: string; depart_date: string; deleted_at: string | null }
      | undefined;
    if (!row || !trip || trip.deleted_at || trip.device_id !== deviceId) return notFound();

    const today = todayKst();
    const body: ItemDetail = {
      today,
      trip: { trip_id: trip.trip_id, title: trip.title, country: trip.country, depart_date: trip.depart_date, ended: today > trip.depart_date },
      item: toItemRow(row as unknown as ItemDbRow, trip.country),
    };
    return NextResponse.json(body);
  } catch (e) {
    console.error("[api/items/:id GET]", e);
    return serverError();
  }
}

const SCREENS = ["home", "list", "detail"] as const;

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/items/[id]">) {
  const deviceId = deviceIdFrom(req);
  const { id } = await ctx.params;
  if (!deviceId) return badRequest();
  if (!isUuid(id)) return notFound();

  const body = (await req.json().catch(() => null)) as { checked?: unknown; screen?: unknown } | null;
  if (typeof body?.checked !== "boolean" || !SCREENS.includes(body.screen as (typeof SCREENS)[number])) return badRequest();

  const { data, error } = await db().rpc("set_item_checked", {
    p_device_id: deviceId,
    p_item_id: id,
    p_checked: body.checked,
    p_screen: body.screen,
    p_today: todayKst(),
  });
  if (error) {
    const res = rpcErrorResponse(error);
    if (res) return res;
    console.error("[api/items/:id PATCH]", error);
    return serverError();
  }
  const { changed: _c, ...result } = data as CheckResult & { changed: boolean };
  return NextResponse.json(result satisfies CheckResult);
}
