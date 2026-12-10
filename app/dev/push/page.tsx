// 개발 순서 1단계 전용 테스트 화면. ENABLE_PUSH_TEST=1일 때만 열린다.
import { notFound } from "next/navigation";
import PushTest from "./PushTest";

export const dynamic = "force-dynamic";

export default function Page() {
  if (process.env.ENABLE_PUSH_TEST !== "1") notFound();
  return <PushTest />;
}
