// POST /api/trips/:id/preview — 여행 정보 수정(S-09)에서 바뀌는 내용 계산만 하고 저장하지 않는다 (개발 설계서 6장)
import { NextResponse, type NextRequest } from "next/server";
import { badRequest, deviceIdFrom, isUuid, serverError } from "@/lib/server/device";
import { endedTrip, notFound } from "@/lib/server/items";
import { loadForEdit } from "@/lib/server/trip-edit";
import { todayKst } from "@/lib/dates";
import { parseEditInput, planEdit, previewDateError, previewOf } from "@/lib/trip-edit";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/trips/[id]/preview">) {
  const deviceId = deviceIdFrom(req);
  const { id } = await ctx.params;
  if (!deviceId || !isUuid(id)) return notFound();
  try {
    const src = await loadForEdit(deviceId, id.toLowerCase());
    if (!src) return notFound();
    const today = todayKst();
    if (today > src.trip.depart_date) return endedTrip();
    const input = parseEditInput(await req.json().catch(() => null), src.trip.country);
    if (!input || previewDateError(src.trip, input, today)) return badRequest();
    return NextResponse.json(previewOf(planEdit(src.trip, src.items, input, today)));
  } catch (e) {
    console.error("[api/trips/:id/preview]", e);
    return serverError();
  }
}
