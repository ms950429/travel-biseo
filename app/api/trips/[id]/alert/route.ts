// PATCH /api/trips/:id/alert — 여행 알림 켜기·끄기와 시각 저장 (S-10, 기능명세서 F-07 / 개발 설계서 6장)
// 화면에서 바꾸는 즉시 부른다. 바뀐 값은 alert_setting_logs에 남는다(supabase set_trip_alert).
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { badRequest, deviceIdFrom, isUuid, serverError } from "@/lib/server/device";
import { notFound, rpcErrorResponse } from "@/lib/server/items";
import { todayKst } from "@/lib/dates";

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/trips/[id]/alert">) {
  const deviceId = deviceIdFrom(req);
  const { id } = await ctx.params;
  if (!deviceId || !isUuid(id)) return notFound();

  const body = (await req.json().catch(() => null)) as { alert_on?: unknown; alert_hour?: unknown } | null;
  const on = body?.alert_on;
  const hour = body?.alert_hour;
  if (typeof on !== "boolean" || typeof hour !== "number" || !Number.isInteger(hour) || hour < 0 || hour > 23) return badRequest();

  try {
    const { error } = await db().rpc("set_trip_alert", {
      p_device_id: deviceId,
      p_trip_id: id.toLowerCase(),
      p_on: on,
      p_hour: hour,
      p_today: todayKst(),
    });
    const mapped = rpcErrorResponse(error);
    if (mapped) return mapped;
    if (error) throw error;
    return NextResponse.json({ alert_on: on, alert_hour: hour });
  } catch (e) {
    console.error("[api/trips/:id/alert PATCH]", e);
    return serverError();
  }
}
