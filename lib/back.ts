// 뒤로 가기: 들어온 화면이 있으면 그곳으로, 주소로 바로 열었으면 fallback으로 (기능명세서 2장)
import type { useRouter } from "next/navigation";

export function goBack(router: ReturnType<typeof useRouter>, fallback: string) {
  if (window.history.length > 1) router.back();
  else router.replace(fallback);
}
