// GET /api/keepalive — Vercel Cron이 하루 1번 불러 DB를 한 번 조회한다 (개발 설계서 11장 2번)
// Supabase 무료 요금제가 활동이 적어 멈추지 않게 하려는 것이다. 응답에 데이터는 담지 않는다.
import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const { error } = await db().from("devices").select("device_id", { head: true, count: "exact" }).limit(1);
  if (error) {
    console.error("[api/keepalive]", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
