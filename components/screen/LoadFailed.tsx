import { Notice } from "@/components/ds";

/** 화면을 불러오지 못했을 때 맨 위에 두는 안내(저장 실패와 같은 Notice error 모양, decisions.md D-037) */
export function LoadFailed() {
  return (
    <Notice tone="error" title="불러오지 못했어요.">
      잠시 뒤 다시 열어 주세요.
    </Notice>
  );
}
