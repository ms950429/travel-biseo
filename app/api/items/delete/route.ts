// POST /api/items/delete — 항목 여러 개 삭제 (S-06 편집 모드, S-07 / 기능명세서 F-08, 4장 9번)
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { badRequest, deviceIdFrom, isUuid, serverError } from "@/lib/server/device";
import { rpcErrorResponse } from "@/lib/server/items";
import { todayKst } from "@/lib/dates";

export async function POST(req: NextRequest) {
  const deviceId = deviceIdFrom(req);
  if (!deviceId) return badRequest();

  const body = (await req.json().catch(() => null)) as { item_ids?: unknown } | null;
  const ids = body?.item_ids;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 200 || !ids.every(isUuid)) return badRequest();

  const { data, error } = await db().rpc("delete_items", {
    p_device_id: deviceId,
    p_item_ids: [...new Set(ids.map((i) => i.toLowerCase()))],
    p_today: todayKst(),
  });
  if (error) {
    const res = rpcErrorResponse(error);
    if (res) return res;
    console.error("[api/items/delete POST]", error);
    return serverError();
  }
  return NextResponse.json({ deleted: data });
}
