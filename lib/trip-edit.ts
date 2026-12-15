// 여행 정보 수정(S-09)의 다시 계산 (기능명세서 F-09, 4장 2·6·8번 / 개발 설계서 5장 "출발일을 바꿀 때", "조건을 바꿀 때")
// 미리보기(POST /api/trips/:id/preview)와 저장(PATCH /api/trips/:id)이 같은 이 계산을 쓴다.
import { deadline, departError, diffDays, isDateStr, recDate, returnError, type DateStr } from "./dates";
import {
  COMPANIONS,
  STYLES,
  defaultTitle,
  evidence,
  selectEvidence,
  type Companion,
  type Country,
  type NewItem,
  type Style,
  type TripConditions,
} from "./trip";

export const TITLE_MAX = 20;

export type EditTrip = {
  title: string;
  title_edited: boolean;
  country: Country;
  bali: boolean;
  depart_date: DateStr;
  return_date: DateStr;
  companion: Companion;
  styles: Style[];
};

export type EditItem = {
  item_id: string;
  source: "recommended" | "custom";
  evidence_id: string | null;
  days_before: number;
  checked: boolean;
  deleted: boolean;
  removed_by_condition: boolean;
};

export type EditInput = {
  title: string;
  depart_date: DateStr;
  return_date: DateStr;
  companion: Companion;
  styles: Style[];
  bali: boolean;
};

export type ChangedField = "title" | "depart_date" | "return_date" | "companion" | "styles" | "bali";

export type EditPlan = {
  trip: { title: string; title_edited: boolean; depart_date: DateStr; return_date: DateStr; companion: Companion; styles: Style[]; bali: boolean };
  changed: ChangedField[];
  date_shift_days: number;
  moves: { item_id: string; rec_date: DateStr; deadline: DateStr; past_at_assign: boolean }[]; // 출발일이 바뀌면 삭제 안 한 모든 항목
  remove: string[]; // 빠지는 조건의 미체크 추천 항목
  add: NewItem[]; // 새로 조건이 맞게 된 근거표 항목(사용자가 삭제한 항목 제외)
  auto_title: string | null; // 제목이 자동으로 바뀔 때만
};

/** 글자 수(이모지·한글 모두 한 글자) */
export const charCount = (s: string) => [...s].length;

/** 요청 본문 검사. 모양이 틀리면 null */
export function parseEditInput(body: unknown, country: Country): EditInput | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (typeof b.title !== "string") return null;
  const title = b.title.trim();
  if (!title || charCount(title) > TITLE_MAX) return null;
  if (!isDateStr(b.depart_date) || !isDateStr(b.return_date)) return null;
  if (!COMPANIONS.includes(b.companion as Companion)) return null;
  if (!Array.isArray(b.styles) || !b.styles.every((s) => STYLES.includes(s as Style))) return null;
  if (typeof b.bali !== "boolean" || (b.bali && country !== "인도네시아")) return null;
  return {
    title,
    depart_date: b.depart_date,
    return_date: b.return_date,
    companion: b.companion as Companion,
    styles: STYLES.filter((s) => (b.styles as string[]).includes(s)),
    bali: b.bali,
  };
}

/** 미리보기용: 출발일만 검사한다. 귀국일 오류가 있어도 바뀌는 내용은 보여준다(TC-S09-06) */
export function previewDateError(trip: EditTrip, input: EditInput, today: DateStr): string | null {
  return input.depart_date !== trip.depart_date ? departError(input.depart_date, today) : null;
}

/** 바뀐 날짜만 검사한다. 출발일이 바뀌면 귀국일도 새 출발일 기준으로 다시 검사한다(4장 6번). 문제가 있으면 오류 문구 */
export function editDateError(trip: EditTrip, input: EditInput, today: DateStr): string | null {
  const departChanged = input.depart_date !== trip.depart_date;
  const returnChanged = input.return_date !== trip.return_date;
  if (departChanged) return departError(input.depart_date, today) ?? returnError(input.depart_date, input.return_date);
  if (returnChanged) return returnError(input.depart_date, input.return_date);
  return null;
}

export function planEdit(trip: EditTrip, items: EditItem[], input: EditInput, today: DateStr): EditPlan {
  const departChanged = input.depart_date !== trip.depart_date;

  // 제목: 자동 제목이면(직접 바꾼 적 없음) 출발일을 따라 바뀐다. 화면이 보낸 값이 그 자동 제목이면 직접 바꾼 것으로 보지 않는다.
  const autoNow = !trip.title_edited && departChanged ? defaultTitle(trip.country, input.depart_date) : null;
  let title = trip.title;
  let title_edited = trip.title_edited;
  let auto_title: string | null = null;
  if (autoNow) {
    if (input.title === autoNow) {
      title = autoNow;
      auto_title = autoNow;
    } else {
      title = input.title; // 출발일을 바꾸면서 제목도 직접 고쳤다
      title_edited = true;
    }
  } else if (input.title !== trip.title) {
    title = input.title;
    title_edited = true;
  }

  const changed: ChangedField[] = [];
  if (title !== trip.title) changed.push("title");
  if (departChanged) changed.push("depart_date");
  if (input.return_date !== trip.return_date) changed.push("return_date");
  if (input.companion !== trip.companion) changed.push("companion");
  if (input.styles.join(",") !== trip.styles.join(",")) changed.push("styles");
  if (input.bali !== trip.bali) changed.push("bali");

  const alive = items.filter((i) => !i.deleted);
  const moves = departChanged
    ? alive.map((i) => {
        const rec = recDate(input.depart_date, i.days_before);
        return { item_id: i.item_id, rec_date: rec, deadline: deadline(input.depart_date, i.days_before), past_at_assign: rec < today };
      })
    : [];

  // 조건 변경: 옛 조건과 새 조건의 근거표 항목 차이
  const oldCond: TripConditions = { country: trip.country, bali: trip.bali, companion: trip.companion, styles: trip.styles };
  const newCond: TripConditions = { country: trip.country, bali: input.bali, companion: input.companion, styles: input.styles };
  const oldIds = new Set(selectEvidence(oldCond).map((e) => e.id));
  const newIds = new Set(selectEvidence(newCond).map((e) => e.id));

  const remove = alive
    .filter((i) => i.source === "recommended" && !i.checked && i.evidence_id && oldIds.has(i.evidence_id) && !newIds.has(i.evidence_id))
    .map((i) => i.item_id);

  const userDeleted = new Set(items.filter((i) => i.deleted && !i.removed_by_condition && i.evidence_id).map((i) => i.evidence_id!));
  const aliveIds = new Set(alive.map((i) => i.evidence_id).filter(Boolean));
  const add: NewItem[] = [...newIds]
    .filter((id) => !oldIds.has(id) && !userDeleted.has(id) && !aliveIds.has(id))
    .map((id) => {
      const x = evidence(id)!;
      const rec = recDate(input.depart_date, x.days_before);
      return { evidence_id: id, days_before: x.days_before, rec_date: rec, deadline: deadline(input.depart_date, x.days_before), past_at_assign: rec < today };
    });

  return {
    trip: { title, title_edited, depart_date: input.depart_date, return_date: input.return_date, companion: input.companion, styles: input.styles, bali: input.bali },
    changed,
    date_shift_days: diffDays(trip.depart_date, input.depart_date),
    moves,
    remove,
    add,
    auto_title,
  };
}

/** 미리보기 응답(화면이 문장으로 만든다) */
export type EditPreview = {
  changed: ChangedField[];
  date_shift_days: number;
  shifted_count: number; // 날짜가 옮겨지는 항목 수(출발일이 바뀔 때만)
  auto_title: string | null;
  items_added: number;
  items_removed: number;
};

export function previewOf(plan: EditPlan): EditPreview {
  return {
    changed: plan.changed,
    date_shift_days: plan.date_shift_days,
    shifted_count: plan.moves.length,
    auto_title: plan.auto_title,
    items_added: plan.add.length,
    items_removed: plan.remove.length,
  };
}
