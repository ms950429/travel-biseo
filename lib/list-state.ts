// 전체 목록(S-06)의 보기와 날짜 묶음 접힘 상태를 서비스를 연 동안 여행마다 기억한다(decisions.md D-015).
// 새로고침하거나 다시 열면 사라지고 처음 상태로 돌아간다.

export type ListView = "all" | "left";
type State = { view: ListView; open: Record<string, boolean>; expand?: string };

const store = new Map<string, State>();

/** S-06을 열 때 쓸 상태. 항목을 추가한 날짜가 있으면 펼친 상태로 준다(읽기만 하고 바꾸지 않는다). */
export function initialListState(tripId: string): { view: ListView; open: Record<string, boolean> } {
  const st = store.get(tripId);
  const open = { ...(st?.open ?? {}) };
  if (st?.expand) open[st.expand] = true;
  return { view: st?.view ?? "all", open };
}
/** 지금 상태를 기억한다. 펼칠 날짜는 이미 open에 들어갔으므로 지운다. */
export function saveListState(tripId: string, view: ListView, open: Record<string, boolean>) {
  store.set(tripId, { view, open });
}
/** 항목을 추가한 날짜 묶음을 S-06에 돌아왔을 때 펼친다. */
export function expandOnReturn(tripId: string, date: string) {
  const cur = store.get(tripId);
  store.set(tripId, { view: cur?.view ?? "all", open: cur?.open ?? {}, expand: date });
}
