import type { MouseEvent } from "react";

/** 기기 기본 달력을 연다(decisions.md D-012). 지원하지 않는 브라우저는 칸을 누르면 저절로 열린다. */
export function openPicker(e: MouseEvent<HTMLInputElement>) {
  try {
    e.currentTarget.showPicker?.();
  } catch {
    // 이미 열려 있거나 지원하지 않으면 그대로 둔다
  }
}
