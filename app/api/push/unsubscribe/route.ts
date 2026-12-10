// POST /api/push/unsubscribe — 권한이 꺼진 것을 화면이 알았을 때 구독 해제 (개발 설계서 6·7장)
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { badRequest, deviceIdFrom, serverError } from "@/lib/server/device";

export async function POST(req: NextRequest) {
  const deviceId = deviceIdFrom(req);
  if (!deviceId) return badRequest();

  const { error } = await db()
    .from("push_subscriptions")
    .update({ status: "revoked", revoked_at: new Date().toISOString(), revoked_reason: "permission" })
    .eq("device_id", deviceId)
    .eq("status", "active");
  if (error) {
    console.error("[api/push/unsubscribe]", error);
    return serverError();
  }
  return NextResponse.json({ ok: true });
}
