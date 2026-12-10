import Link from "next/link";

export const dynamic = "force-dynamic";

// S-01 시작 화면은 개발 순서 2단계(F-01)에서 만든다. 지금은 배포 확인용 자리만 둔다.
// 아이폰 홈 화면 아이콘은 manifest의 start_url("/")로 열리므로, 1단계 동안만 테스트 화면 링크를 둔다.
export default function Page() {
  return (
    <main
      style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", gap: 24, alignItems: "center", justifyContent: "center" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/logo.svg" alt="여행비서" style={{ height: 56 }} />
      {process.env.ENABLE_PUSH_TEST === "1" && (
        <Link href="/dev/push" className="btn btn-secondary">
          알림 수신 테스트
        </Link>
      )}
    </main>
  );
}
