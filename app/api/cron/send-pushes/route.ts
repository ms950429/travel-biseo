// POST /api/cron/send-pushes — 매시 알림 발송 (기능명세서 F-07 / 개발 설계서 7장, 11장 10번)
// Supabase Cron이 매시 0분에 Authorization: Bearer CRON_SECRET 헤더로 부른다. 다른 호출은 401.
// 실패한 알림은 다시 보내지 않고 push_logs에 기록만 남긴다(11장 5번).
import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/supabase";
import { hourKst, kstMidnightIso, todayKst } from "@/lib/dates";
import { parseServiceAccount, sendWebPush } from "@/lib/fcm";
import { ITEM_COLUMNS, type ItemDbRow } from "@/lib/server/items";
import { planPushes, pushLink, type PushItem, type PushTrip } from "@/lib/server/pushes";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

export async function POST(req: NextRequest) {
  // 내 PC 개발 서버에서만: ?dry=1&hour=9 로 보낼 알림을 계산만 해 본다(발송·기록 없음)
  const dry = process.env.NODE_ENV === "development" && req.nextUrl.searchParams.get("dry") === "1";
  if (!dry && !authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const now = new Date();
  const today = todayKst(now);
  const hour = dry ? Number(req.nextUrl.searchParams.get("hour") ?? hourKst(now)) : hourKst(now);

  try {
    // 2. 대상 여행: 삭제 안 함, 알림 켬, 지금 시각, 출발일 ≥ 오늘
    const { data: tripRows, error: tripErr } = await db()
      .from("trips")
      .select(`trip_id, device_id, title, depart_date, created_at, items(${ITEM_COLUMNS}, deleted_at)`)
      .is("deleted_at", null)
      .eq("alert_on", true)
      .eq("alert_hour", hour)
      .gte("depart_date", today);
    if (tripErr) throw tripErr;
    if (!tripRows.length) return NextResponse.json({ today, hour, sent: 0, failed: 0 });

    const deviceIds = [...new Set(tripRows.map((t) => t.device_id as string))];

    // 그 기기의 사용 중 구독(기기마다 하나)
    const { data: subs, error: subErr } = await db()
      .from("push_subscriptions")
      .select("subscription_id, device_id, fcm_token")
      .eq("status", "active")
      .in("device_id", deviceIds);
    if (subErr) throw subErr;
    const subOf = new Map(subs.map((s) => [s.device_id as string, s]));

    // 4. 오늘 이미 알림에 담긴 여행
    const { data: logs, error: logErr } = await db()
      .from("push_logs")
      .select("items")
      .in("device_id", deviceIds)
      .gte("sent_at", kstMidnightIso(today));
    if (logErr) throw logErr;
    const sentToday = new Set(logs.flatMap((l) => (l.items as PushItem[]).map((i) => i.trip_id)));

    const trips: PushTrip[] = tripRows
      .filter((t) => subOf.has(t.device_id as string))
      .map((t) => ({
        trip_id: t.trip_id,
        device_id: t.device_id,
        title: t.title,
        depart_date: t.depart_date,
        created_at: t.created_at,
        items: (t.items as (ItemDbRow & { deleted_at: string | null })[]).filter((i) => !i.deleted_at),
      }));

    // 3·5·6. 오늘 할 일이 있는 여행만, 기기마다 하나(두 여행이면 묶음)
    const plans = planPushes(trips, today, sentToday, () => crypto.randomUUID());
    if (dry) return NextResponse.json({ today, hour, dry: true, plans });
    if (!plans.length) return NextResponse.json({ today, hour, sent: 0, failed: 0 });

    // 7·8. FCM으로 보내고 기록
    const sa = parseServiceAccount(process.env.FIREBASE_SERVICE_ACCOUNT);
    let sent = 0;
    let failed = 0;
    for (const p of plans) {
      const sub = subOf.get(p.device_id)!;
      let result: "success" | "fail" = "fail";
      let error: string | null = null;
      try {
        const r = await sendWebPush(sa, { token: sub.fcm_token, title: p.title, body: p.body, link: pushLink(req.nextUrl.origin, p) });
        if (r.ok) result = "success";
        else {
          error = `${r.status} ${r.errorCode ?? ""} ${r.message}`.trim();
          if (r.unregistered) {
            const { error: revErr } = await db()
              .from("push_subscriptions")
              .update({ status: "revoked", revoked_at: new Date().toISOString(), revoked_reason: "unregistered" })
              .eq("subscription_id", sub.subscription_id)
              .eq("status", "active");
            if (revErr) console.error("[send-pushes revoke]", revErr);
          }
        }
      } catch (e) {
        error = e instanceof Error ? e.message : String(e);
      }
      if (result === "success") sent++;
      else failed++;

      const { error: insErr } = await db()
        .from("push_logs")
        .insert({ push_id: p.push_id, device_id: p.device_id, combined: p.combined, result, error, items: p.items });
      if (insErr) console.error("[send-pushes log]", insErr);
    }
    return NextResponse.json({ today, hour, sent, failed });
  } catch (e) {
    console.error("[api/cron/send-pushes]", e);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
