// 여행 조건, 맞춤 목록 생성(F-04), 권장 시점 배정(F-05), 근거표 문장·링크 (개발 설계서 4·5장).
// 서버와 화면이 같은 이 파일을 쓴다.
import itemsData from "@/data/items.json";
import countriesData from "@/data/countries.json";
import { deadline, departError, isDateStr, recDate, returnError, type DateStr } from "./dates";

export const COUNTRIES = ["일본", "중국", "베트남", "미국", "인도네시아"] as const;
export const COMPANIONS = ["혼자", "친구·연인", "아이 동반 가족", "부모님 동반 가족"] as const;
export const STYLES = ["관광·맛집", "휴양", "쇼핑", "액티비티"] as const;
export const CUSTOM_NAME_MAX = 30; // 직접 추가 항목 이름 최대 글자 수(개발 설계서 5장)

export type Country = (typeof COUNTRIES)[number];
export type Companion = (typeof COMPANIONS)[number];
export type Style = (typeof STYLES)[number];

export type EvidenceItem = {
  id: string;
  name: string;
  days_before: number;
  cond: { country?: string[]; companion?: string[]; style?: string[]; bali?: boolean };
  why: string;
  what?: string; // "무엇인가요"(S-07). 설명이 필요한 항목만 있다
  source: string;
  order: number;
  retired?: boolean;
};
type CountryInfo = { country: string; passport_text: string; medicine_url: string; official_url: string };

export const EVIDENCE = itemsData as EvidenceItem[];
const EVIDENCE_BY_ID = new Map(EVIDENCE.map((x) => [x.id, x]));
const COUNTRY_INFO = new Map((countriesData as CountryInfo[]).map((x) => [x.country, x]));

export function evidence(id: string): EvidenceItem | undefined {
  return EVIDENCE_BY_ID.get(id);
}

export type TripConditions = { country: Country; bali: boolean; companion: Companion; styles: Style[] };

/** 근거표 적용 조건이 여행 조건에 맞는지 (기능명세서 4장 19번: 키끼리는 +, 한 키 안은 ·) */
export function matches(cond: EvidenceItem["cond"], t: TripConditions): boolean {
  if (cond.country && !cond.country.includes(t.country)) return false;
  if (cond.companion && !cond.companion.includes(t.companion)) return false;
  if (cond.style && !cond.style.some((s) => (t.styles as string[]).includes(s))) return false;
  if (cond.bali && !t.bali) return false;
  return true;
}

/** 새 목록에 들어갈 근거표 항목 (근거표 순서, retired 제외) */
export function selectEvidence(t: TripConditions): EvidenceItem[] {
  return EVIDENCE.filter((x) => !x.retired && matches(x.cond, t));
}

export type NewItem = {
  evidence_id: string;
  days_before: number;
  rec_date: DateStr;
  deadline: DateStr;
  past_at_assign: boolean;
};

/** 맞춤 목록 생성 + 권장 시점 배정 (F-04, F-05) */
export function buildItems(t: TripConditions, depart: DateStr, today: DateStr): NewItem[] {
  return selectEvidence(t).map((x) => {
    const rec = recDate(depart, x.days_before);
    return {
      evidence_id: x.id,
      days_before: x.days_before,
      rec_date: rec,
      deadline: deadline(depart, x.days_before),
      past_at_assign: rec < today,
    };
  });
}

/** "왜 지금" 문장. {여권 요건}은 그 여행 국가의 요건으로 바꾼다(개발 설계서 4장) */
export function whyText(item: EvidenceItem, country: string): string {
  return item.why.replace("{여권 요건}", COUNTRY_INFO.get(country)?.passport_text ?? "");
}

/** "공식 안내 보기" 링크. 없으면 null (기능명세서 4장 18번) */
export function officialLink(item: EvidenceItem, country: string): string | null {
  if (/^https?:\/\//.test(item.source)) return item.source;
  if (item.source === "국가별 입국 요건 시트 참고") {
    const info = COUNTRY_INFO.get(country);
    if (item.id === "COM-06") return info?.medicine_url || null;
    if (item.id === "ENT-01") return info?.official_url || null;
  }
  return null;
}

/** 여행 제목 기본값 "국가 + 출발일(월/일)" (기능명세서 4장 5번) */
export function defaultTitle(country: string, depart: DateStr): string {
  const [, m, d] = depart.split("-").map(Number);
  return `${country} ${m}/${d}`;
}

/* ---------- 여행 만들기 입력 검사 (화면과 서버가 같이 쓴다) ---------- */

export type TripInput = {
  country: Country;
  bali: boolean;
  depart_date: DateStr;
  return_date: DateStr;
  companion: Companion;
  styles: Style[];
};

/** 올바르면 정리된 값을, 아니면 null을 준다. */
export function parseTripInput(body: unknown, today: DateStr): TripInput | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (!COUNTRIES.includes(b.country as Country)) return null;
  if (!COMPANIONS.includes(b.companion as Companion)) return null;
  if (typeof b.bali !== "boolean") return null;
  if (b.bali && b.country !== "인도네시아") return null;
  if (!Array.isArray(b.styles) || !b.styles.every((s) => STYLES.includes(s as Style))) return null;
  if (!isDateStr(b.depart_date) || !isDateStr(b.return_date)) return null;
  if (departError(b.depart_date, today) || returnError(b.depart_date, b.return_date)) return null;
  return {
    country: b.country as Country,
    bali: b.bali,
    depart_date: b.depart_date,
    return_date: b.return_date,
    companion: b.companion as Companion,
    // 고른 순서와 상관없이 근거표 선택지 순서로 저장한다
    styles: STYLES.filter((s) => (b.styles as string[]).includes(s)),
  };
}

/* ---------- 항목 정렬 (개발 설계서 5장) ---------- */

export type SortableItem = { source: "recommended" | "custom"; evidence_id: string | null; rec_date: DateStr; created_at: string };

/** 같은 날짜 안: 추천 항목(근거표 순서) → 직접 추가 항목(추가한 순서) */
export function compareItems(a: SortableItem, b: SortableItem): number {
  if (a.rec_date !== b.rec_date) return a.rec_date < b.rec_date ? -1 : 1;
  if (a.source !== b.source) return a.source === "recommended" ? -1 : 1;
  if (a.source === "recommended") return (evidence(a.evidence_id!)?.order ?? 0) - (evidence(b.evidence_id!)?.order ?? 0);
  return a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0;
}
