// 서버 API 공통: 요청의 X-Device-Id 읽기 (개발 설계서 6장)
import "server-only";
import { NextResponse, type NextRequest } from "next/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

/** X-Device-Id가 올바른 uuid면 그 값을, 아니면 null을 준다. */
export function deviceIdFrom(req: NextRequest): string | null {
  const id = req.headers.get("x-device-id");
  return isUuid(id) ? id.toLowerCase() : null;
}

export const badRequest = () => NextResponse.json({ error: "bad_request" }, { status: 400 });
export const serverError = () => NextResponse.json({ error: "server_error" }, { status: 500 });
