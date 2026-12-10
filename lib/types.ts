// 서버 API 응답 모양 (화면과 서버가 같이 쓴다)
import type { DateStr } from "./dates";

export type TripInfo = {
  trip_id: string;
  title: string;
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
  link: string | null;
  days_before: number;
  rec_date: DateStr;
  checked: boolean;
};

export type TripDetail = { today: DateStr; trip: TripInfo; items: ItemRow[] };
