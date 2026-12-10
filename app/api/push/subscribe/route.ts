// POST /api/push/subscribe — FCM 토큰 저장 (개발 설계서 6·7장)
// 열 때마다 보낸다. 같은 토큰이 이 기기에 active로 있으면 그대로 두고, 없으면 새로 만든다.
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { badRequest, deviceIdFrom, serverError } from "@/lib/server/device";

export async function POST(req: NextRequest) {
  const deviceId = deviceIdFrom(req);
  if (!deviceId) return badRequest();
  const body = (await req.json().catch(() => null)) as { token?: unknown } | null;
  const token = body?.token;
  if (typeof token !== "string" || token.length < 20 || token.length > 4096) return badRequest();

  const { error } = await db().rpc("subscribe_push", { p_device_id: deviceId, p_token: token });
  if (error) {
    console.error("[api/push/subscribe]", error);
    return serverError();
  }
  return NextResponse.json({ ok: true });
}
