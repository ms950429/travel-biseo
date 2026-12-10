// 화면 위 뒤로·닫기·연필 버튼 (와이어프레임 source의 인라인 SVG 그대로)
import type { ReactNode } from "react";
import s from "./topbar.module.css";

const PATHS = {
  back: ["M15 18l-6-6 6-6"],
  close: ["M18 6L6 18", "M6 6l12 12"],
};

export function BackButton(p: { kind?: "back" | "close"; onClick: () => void }) {
  const kind = p.kind ?? "back";
  return (
    <button type="button" aria-label={kind === "back" ? "뒤로" : "닫기"} className={s.back} onClick={p.onClick}>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {PATHS[kind].map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    </button>
  );
}

export function PencilButton(p: { onClick: () => void }) {
  return (
    <button type="button" aria-label="여행 정보 수정" className={s.pencil} onClick={p.onClick}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z" />
      </svg>
    </button>
  );
}

export function TopBar(p: { children: ReactNode }) {
  return <div className={s.bar}>{p.children}</div>;
}
