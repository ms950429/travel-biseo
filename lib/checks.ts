// 항목 체크·체크 해제 (기능명세서 F-08, 6-1 item_check / item_uncheck). 브라우저에서만 쓴다.
import { api } from "./api";
import { diffDays, todayKst } from "./dates";
import { track } from "./ga";
import type { CheckResult } from "./types";

export type CheckScreen = "home" | "list" | "detail";

/** 서버에 저장하고 GA4 이벤트를 보낸다. 실패하면 오류를 던진다(화면이 되돌리고 안내한다). */
export async function saveCheck(itemId: string, checked: boolean, screen: CheckScreen): Promise<CheckResult> {
  const r = await api<CheckResult>(`/api/items/${itemId}`, { method: "PATCH", body: { checked, screen } });
  if (checked) {
    const today = todayKst();
    track("item_check", {
      trip_id: r.trip_id,
      item_id: itemId,
      item_source: r.source,
      timing: `D-${r.days_before}`,
      due_date: r.deadline,
      days_to_due: diffDays(today, r.deadline),
      on_time: today <= r.deadline,
      screen,
    });
  } else {
    track("item_uncheck", { trip_id: r.trip_id, item_id: itemId, screen });
  }
  return r;
}
