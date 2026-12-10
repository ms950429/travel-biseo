// POST /api/trips/:id/items — 직접 추가 항목 (S-08 / 기능명세서 F-08, 4장 14번, 개발 설계서 5장)
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { badRequest, deviceIdFrom, isUuid, serverError } from "@/lib/server/device";
import { endedTrip, notFound, rpcErrorResponse } from "@/lib/server/items";
import { deadline, diffDays, isDateStr, todayKst } from "@/lib/dates";
import { CUSTOM_NAME_MAX } from "@/lib/trip";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/trips/[id]/items">) {
  const deviceId = deviceIdFrom(req);
  const { id } = await ctx.params;
  if (!deviceId) return badRequest();
  if (!isUuid(id)) return notFound();

  const body = (await req.json().catch(() => null)) as { name?: unknown; date?: unknown } | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const date = body?.date;
  if (name.length < 1 || [...name].length > CUSTOM_NAME_MAX || !isDateStr(date)) return badRequest();

  try {
    const today = todayKst();
    const { data: trip, error } = await db()
      .from("trips")
      .select("device_id, depart_date")
      .eq("trip_id", id)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw error;
    if (!trip || trip.device_id !== deviceId) return notFound();
    if (today > trip.depart_date) return endedTrip();
    if (date < today || date > trip.depart_date) return badRequest(); // 오늘부터 출발일까지

    const daysBefore = diffDays(date, trip.depart_date);
    const { data: itemId, error: rpcError } = await db().rpc("add_custom_item", {
      p_device_id: deviceId,
      p_trip_id: id,
      p_name: name,
      p_days_before: daysBefore,
      p_rec_date: date,
      p_deadline: deadline(trip.depart_date, daysBefore),
      p_today: today,
    });
    if (rpcError) {
      const res = rpcErrorResponse(rpcError);
      if (res) return res;
      throw rpcError;
    }
    return NextResponse.json({ item_id: itemId, rec_date: date, days_before: daysBefore });
  } catch (e) {
    console.error("[api/trips/:id/items POST]", e);
    return serverError();
  }
}
