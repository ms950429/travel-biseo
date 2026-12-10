// POST /api/devices (개발 설계서 6장, 기능명세서 F-01)
// 첫 방문 등록과, 열 때마다 platform·standalone·last_seen_at 갱신.
// 응답의 has_trips(삭제하지 않은 여행이 하나라도 있는지)로 화면이 / → /home 여부를 정한다.
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { badRequest, deviceIdFrom, serverError } from "@/lib/server/device";

const PLATFORMS = ["android", "ios", "other"] as const;

export async function POST(req: NextRequest) {
  const deviceId = deviceIdFrom(req);
  if (!deviceId) return badRequest();

  const body = (await req.json().catch(() => null)) as { platform?: unknown; standalone?: unknown } | null;
  const platform = body?.platform;
  const standalone = body?.standalone;
  if (!PLATFORMS.includes(platform as (typeof PLATFORMS)[number]) || typeof standalone !== "boolean") {
    return badRequest();
  }

  try {
    const now = new Date().toISOString();
    // created_at은 처음 넣을 때만 기본값으로 채워지고, 갱신 때는 바뀌지 않는다.
    const { error: upsertError } = await db()
      .from("devices")
      .upsert({ device_id: deviceId, platform, standalone, last_seen_at: now }, { onConflict: "device_id" });
    if (upsertError) throw upsertError;

    const { count, error: countError } = await db()
      .from("trips")
      .select("trip_id", { count: "exact", head: true })
      .eq("device_id", deviceId)
      .is("deleted_at", null);
    if (countError) throw countError;

    return NextResponse.json({ has_trips: (count ?? 0) > 0 });
  } catch (e) {
    console.error("[api/devices]", e);
    return serverError();
  }
}
