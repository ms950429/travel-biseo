// 서버 API 공통: 항목 행을 화면용 ItemRow로 바꾸기, RPC 오류를 응답으로 바꾸기
import "server-only";
import { NextResponse } from "next/server";
import { evidence, officialLink, whyText } from "@/lib/trip";
import type { ItemRow } from "@/lib/types";

export type ItemDbRow = {
  item_id: string;
  source: "recommended" | "custom";
  evidence_id: string | null;
  custom_name: string | null;
  days_before: number;
  rec_date: string;
  checked: boolean;
  created_at: string;
};
export const ITEM_COLUMNS = "item_id, source, evidence_id, custom_name, days_before, rec_date, checked, created_at";

/** 이름·"무엇인가요"·"왜 지금"·링크는 근거표의 최신 값으로 채운다(기능명세서 4장 19번). */
export function toItemRow(r: ItemDbRow, country: string): ItemRow {
  const ev = r.evidence_id ? evidence(r.evidence_id) : undefined;
  return {
    item_id: r.item_id,
    custom: r.source === "custom",
    evidence_id: r.evidence_id,
    name: ev ? ev.name : (r.custom_name ?? ""),
    why: ev ? whyText(ev, country) : null,
    what: ev?.what ?? null,
    link: ev ? officialLink(ev, country) : null,
    days_before: r.days_before,
    rec_date: r.rec_date,
    checked: r.checked,
  };
}

export const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });
export const endedTrip = () => NextResponse.json({ error: "ended" }, { status: 403 });

/** Postgres 함수가 낸 오류(not_found / ended)를 응답으로. 그 밖이면 null(500으로 처리). */
export function rpcErrorResponse(error: { message?: string } | null): NextResponse | null {
  if (!error) return null;
  if (error.message?.includes("not_found")) return notFound();
  if (error.message?.includes("ended")) return endedTrip();
  return null;
}
