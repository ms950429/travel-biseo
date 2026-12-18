// 서버 API 응답 모양 (화면과 서버가 같이 쓴다)
import type { DateStr } from "./dates";

export type TripInfo = {
  trip_id: string;
  title: string;
  title_edited: boolean; // 제목을 직접 바꾼 적 있음(없으면 출발일을 따라 바뀐다)
  country: string;
  bali: boolean;
  depart_date: DateStr;
  return_date: DateStr;
  companion: string;
  styles: string[];
  alert_on: boolean;
  alert_hour: number;
  ended: boolean; // 지난 여행(오늘 > 출발일)
};

export type ItemRow = {
  item_id: string;
  custom: boolean;
  evidence_id: string | null;
  name: string;
  why: string | null;
  what: string | null; // "무엇인가요"(S-07)
  link: string | null;
  days_before: number;
  rec_date: DateStr;
  checked: boolean;
};

export type TripDetail = { today: DateStr; trip: TripInfo; items: ItemRow[] };

/** GET /api/home — 홈(S-05)의 여행 카드 하나 */
export type HomeTrip = {
  trip_id: string;
  title: string;
  depart_date: DateStr;
  return_date: DateStr;
  companion: string;
  done: number; // 체크한 항목 수(삭제 제외)
  total: number; // 전체 항목 수(삭제 제외)
  todo: ItemRow[]; // 체크 안 한 이전 할 일 → 오늘 할 일 (기능명세서 F-06 순서)
  next_date: DateStr | null; // 오늘 뒤 첫 할 일 날짜. 없으면 null
};
export type HomeData = { today: DateStr; trips: HomeTrip[] };

/** GET /api/items/:id — 항목 상세(S-07) */
export type ItemDetail = {
  today: DateStr;
  trip: { trip_id: string; title: string; country: string; depart_date: DateStr; ended: boolean };
  item: ItemRow;
};

/** PATCH /api/items/:id 응답 — GA4 item_check 파라미터를 채운다 */
export type CheckResult = {
  trip_id: string;
  source: "recommended" | "custom";
  days_before: number;
  rec_date: DateStr;
  deadline: DateStr;
};

/** GET /api/trips?tab=live|ended — 여행 리스트(S-11)의 줄 하나 */
export type TripListRow = {
  trip_id: string;
  title: string;
  country: string;
  depart_date: DateStr;
  return_date: DateStr;
  alert_on: boolean;
  alert_hour: number;
  item_count: number;
  done_count: number;
};
export type TripListData = { today: DateStr; trips: TripListRow[] };
