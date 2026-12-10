// 날짜 계산 (개발 설계서 5장). 서버와 화면이 같은 이 파일을 쓴다.
// 날짜는 한국 날짜 "YYYY-MM-DD" 문자열로 다룬다. "오늘"은 Asia/Seoul 기준이다.

export type DateStr = string; // "2027-01-20"

const DAY = 86_400_000;
export const TIMINGS = [30, 14, 7, 3, 1] as const; // 권장 시점(D-n)

/** 지금 한국 시각의 시(0~23). 매시 알림 발송 작업이 쓴다 */
export function hourKst(now: Date = new Date()): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", hour: "numeric", hourCycle: "h23" }).format(now)) % 24;
}

/** 한국 날짜 d의 0시를 UTC ISO 문자열로 ("2027-01-15" → "2027-01-14T15:00:00.000Z") */
export function kstMidnightIso(d: DateStr): string {
  return new Date(`${d}T00:00:00+09:00`).toISOString();
}

/** 지금 한국 날짜 */
export function todayKst(now: Date = new Date()): DateStr {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isDateStr(v: unknown): v is DateStr {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const toUtc = (d: DateStr) => Date.parse(d + "T00:00:00Z");
const fromUtc = (ms: number): DateStr => new Date(ms).toISOString().slice(0, 10);

export function addDays(d: DateStr, n: number): DateStr {
  return fromUtc(toUtc(d) + n * DAY);
}

/** b − a (일) */
export function diffDays(a: DateStr, b: DateStr): number {
  return Math.round((toUtc(b) - toUtc(a)) / DAY);
}

/** 1년 뒤 같은 날짜. 2월 29일이면 2월 28일(개발 설계서 5장 입력 검사) */
export function oneYearLater(d: DateStr): DateStr {
  const [y, m, day] = d.split("-").map(Number);
  const ny = y + 1;
  const leap = (ny % 4 === 0 && ny % 100 !== 0) || ny % 400 === 0;
  const dd = m === 2 && day === 29 && !leap ? 28 : day;
  return `${ny}-${String(m).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
}

/** 권장 날짜 = 출발일 − days_before */
export function recDate(depart: DateStr, daysBefore: number): DateStr {
  return addDays(depart, -daysBefore);
}

/**
 * 권장 기한 (기능명세서 4장 1번). days_before보다 작은 권장 시점 중 가장 큰 값 t → 출발일 − (t + 1).
 * 없으면(days_before ≤ 1) 출발일.
 */
export function deadline(depart: DateStr, daysBefore: number): DateStr {
  const t = TIMINGS.find((x) => x < daysBefore);
  return t === undefined ? depart : addDays(depart, -(t + 1));
}

/* ---------- 입력 검사 (기능명세서 4장 6번, 개발 설계서 5장) ---------- */

export const DATE_ERRORS = {
  depart: "출발일은 내일부터 1년 안으로 골라 주세요.",
  order: "귀국일은 출발일과 같거나 그 뒤여야 해요.",
  length: "여행 기간은 90일까지 정할 수 있어요.",
} as const;

export const MAX_TRIP_DAYS = 90;

/** 출발일로 고를 수 있는 범위 */
export function departRange(today: DateStr) {
  return { min: addDays(today, 1), max: oneYearLater(today) };
}

/** 귀국일로 고를 수 있는 범위 */
export function returnRange(depart: DateStr) {
  return { min: depart, max: addDays(depart, MAX_TRIP_DAYS - 1) };
}

export function departError(depart: DateStr, today: DateStr): string | null {
  const { min, max } = departRange(today);
  return depart < min || depart > max ? DATE_ERRORS.depart : null;
}

export function returnError(depart: DateStr, ret: DateStr): string | null {
  if (ret < depart) return DATE_ERRORS.order;
  if (diffDays(depart, ret) + 1 > MAX_TRIP_DAYS) return DATE_ERRORS.length;
  return null;
}

/** 여행 기간(출발일과 귀국일을 모두 센 날 수) */
export function tripDays(depart: DateStr, ret: DateStr): number {
  return diffDays(depart, ret) + 1;
}

/* ---------- 보여주는 형식 ---------- */

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const parts = (d: DateStr) => d.split("-").map(Number) as [number, number, number];

/** "2/14" (여행 제목 등, 앞에 0 없음) */
export function formatMD(d: DateStr): string {
  const [, m, day] = parts(d);
  return `${m}/${day}`;
}

/** "1월 15일 (금)" */
export function formatKoreanDate(d: DateStr): string {
  const [, m, day] = parts(d);
  return `${m}월 ${day}일 (${WEEK[new Date(toUtc(d)).getUTCDay()]})`;
}

/** 날짜 묶음 제목·항목 상세용 D-n: "출발 D-30" / "출발 당일" (진행 중인 여행에만 쓴다) */
export function departLabel(depart: DateStr, d: DateStr): string {
  const n = diffDays(d, depart);
  return n === 0 ? "출발 당일" : `출발 D-${n}`;
}

/** "1월 15일" (홈의 다음 할 일 날짜) */
export function formatMonthDay(d: DateStr): string {
  const [, m, day] = parts(d);
  return `${m}월 ${day}일`;
}

/** 여행 기간: "1월 20일~23일" / "1월 30일~2월 2일" / 하루면 "1월 20일" (decisions.md D-017) */
export function formatRange(depart: DateStr, ret: DateStr): string {
  if (depart === ret) return formatMonthDay(depart);
  const [y1, m1] = parts(depart);
  const [y2, m2, d2] = parts(ret);
  return `${formatMonthDay(depart)}~${y1 === y2 && m1 === m2 ? `${d2}일` : formatMonthDay(ret)}`;
}

/** 여행 카드 배지: "D-7" / 출발 당일 "D-Day" (진행 중인 여행에만 쓴다) */
export function ddayBadge(depart: DateStr, today: DateStr): string {
  const n = diffDays(today, depart);
  return n === 0 ? "D-Day" : `D-${n}`;
}
