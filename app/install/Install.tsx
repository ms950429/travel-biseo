"use client";

// S-02 홈 화면 추가 안내 (기능명세서 F-02 / 와이어프레임 S02-homescreen / 개발 설계서 6장 "들어오는 순서")
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HomeScreenGuide, Icon, Logo } from "@/components/ds";
import { goBack } from "@/lib/back";
import { isStandalone } from "@/lib/device";
import { track } from "@/lib/ga";
import { SKIP_INSTALL_KEY } from "@/lib/navigation";
import s from "./install.module.css";

/** GA4 homescreen_guide의 browser (아이폰 Chrome은 CriOS) */
function browserName(): string {
  const ua = navigator.userAgent;
  if (/CriOS/i.test(ua)) return "chrome";
  if (/FxiOS|EdgiOS/i.test(ua)) return "other";
  return /Safari/i.test(ua) ? "safari" : "other";
}

export default function Install({ fromCard }: { fromCard: boolean }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // 홈 화면 아이콘으로 열었으면 안내 없이 여행 만들기로
    if (isStandalone()) {
      router.replace("/trips/new");
      return;
    }
    setReady(true);
    track("homescreen_guide", { action: "view", browser: browserName() });
  }, [router]);

  function skip() {
    track("homescreen_guide", { action: "skip", browser: browserName() });
    try {
      localStorage.setItem(SKIP_INSTALL_KEY, "1"); // 이 기기에는 다시 보여주지 않는다
    } catch {
      // 저장하지 못해도 이번에는 계속한다
    }
    // 아이폰 안내 카드에서 들어왔으면 들어온 화면으로, 아니면 S-03으로
    if (fromCard) goBack(router, "/home");
    else router.replace("/trips/new");
  }

  if (!ready) return <main className={s.screen} />;

  return (
    <main className={s.screen}>
      <div className={s.inner}>
        <Logo height={28} />
        <HomeScreenGuide onSkip={skip} />
        <div className={s.example}>
          <div className={s.exampleT}>예: Safari 아래쪽 막대</div>
          {/* 와이어프레임의 예시 그림(Safari 막대). 공유 버튼만 강조한다 */}
          <div className={s.bar} aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18l6-6-6-6" />
            </svg>
            <span className={s.share}>
              <Icon name="share" size={20} />
            </span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5z" />
            </svg>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" />
              <rect x="14" y="3" width="7" height="7" />
              <rect x="3" y="14" width="7" height="7" />
              <rect x="14" y="14" width="7" height="7" />
            </svg>
          </div>
          <div className={s.exampleD}>
            공유 버튼을 누르면 메뉴에 &quot;홈 화면에 추가&quot;가 있어요.
            <br />
            Chrome은 주소창 오른쪽에 공유 버튼이 있어요.
          </div>
        </div>
        <div className={s.grow} />
        <p className={s.foot}>
          웹 브라우저에서 만든 여행은 홈 화면 아이콘으로 열면 보이지 않아요.
          <br />
          홈 화면에 추가한 뒤에 여행을 만들어 주세요.
        </p>
      </div>
    </main>
  );
}
