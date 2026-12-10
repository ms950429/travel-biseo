// 개발 순서 1단계 전용: 휴대폰에서 받은 FCM 토큰으로 바로 알림을 보내 본다.
// ENABLE_PUSH_TEST=1일 때만 열린다. 1단계 확인이 끝나면 이 파일과 app/dev/push를 지운다.
import { NextResponse, type NextRequest } from "next/server";
import { parseServiceAccount, sendWebPush } from "@/lib/fcm";

export const runtime = "nodejs";
export const maxDuration = 60;

// 기능명세서 F-07 문구 예시 그대로
const SAMPLES = {
  single: {
    title: "[일본 1/20] 오늘 할 일 6개",
    body: "오늘 할 일: 환전 외 5개\n이전 할 일: 여권 유효기간 확인 외 2개",
  },
  combined: {
    title: "오늘 할 일이 있어요",
    body: "[일본 1/20] 오늘 할 일 1개 · 이전 할 일 3개\n[인도네시아 2/14] 오늘 할 일 2개",
  },
} as const;

export async function POST(req: NextRequest) {
  if (process.env.ENABLE_PUSH_TEST !== "1") return new NextResponse(null, { status: 404 });

  const { token, delaySec = 0, variant = "single" } = (await req.json()) as {
    token?: string;
    delaySec?: number;
    variant?: keyof typeof SAMPLES;
  };
  if (!token || !(variant in SAMPLES)) return NextResponse.json({ error: "bad request" }, { status: 400 });

  // 화면을 끄거나 다른 화면으로 갈 시간을 준다(백그라운드 수신 확인용).
  const wait = Math.min(Math.max(Number(delaySec) || 0, 0), 30);
  if (wait) await new Promise((r) => setTimeout(r, wait * 1000));

  try {
    const sa = parseServiceAccount(process.env.FIREBASE_SERVICE_ACCOUNT);
    const result = await sendWebPush(sa, {
      token,
      ...SAMPLES[variant],
      link: `${req.nextUrl.origin}/dev/push?from=push&variant=${variant}`,
    });
    return NextResponse.json(result, { status: result.ok ? 200 : 502 });
  } catch (e) {
    return NextResponse.json({ ok: false, message: (e as Error).message }, { status: 500 });
  }
}
