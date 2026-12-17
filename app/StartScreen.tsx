"use client";

// S-01 시작 (기능명세서 F-01, 3장 S-01 / 와이어프레임 Main.dc.html)
// 이 기기에 진행 중이거나 지난 여행이 있으면 S-01을 건너뛰고 홈(S-05)으로 보낸다.
// 서버 답을 기다리는 동안은 배경만 보여주고, 서버가 응답하지 못하면 S-01을 보여준다(decisions.md D-010).
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button, Character, Logo, Notice } from "@/components/ds";
import { pageView } from "@/lib/ga";
import { createTripPath } from "@/lib/navigation";
import { PolicyLink } from "@/components/screen/PolicyLink";
import { useDevice } from "./DeviceProvider";
import s from "./start.module.css";

export default function StartScreen() {
  const router = useRouter();
  const device = useDevice();
  const goHome = device.status === "ready" && device.hasTrips;
  const show = device.status === "error" || (device.status === "ready" && !device.hasTrips);

  useEffect(() => {
    if (goHome) router.replace("/home");
  }, [goHome, router]);

  useEffect(() => {
    if (show) pageView("S-01");
  }, [show]);

  return (
    <main className={s.screen}>
      {show && (
        <div className={s.inner}>
          <Logo height={56} />
          <p className={s.intro}>
            내 여행에 맞는 준비 목록을 만들고
            <br />
            챙길 날이 되면 알려드려요
          </p>
          <div className={s.character}>
            <Character size={164} src="/images/character_checkmark.png" />
          </div>
          <ol className={s.steps}>
            <li>
              <span className={s.num}>1</span>국가·날짜·동반자를 고르면
            </li>
            <li>
              <span className={s.num}>2</span>필요한 것만 담은 목록이 만들어지고
            </li>
            <li>
              <span className={s.num}>3</span>권장 날짜마다 할 일을 알려드려요
            </li>
          </ol>
          <div className={s.spacer} />
          <Button full onClick={() => router.push(createTripPath())}>
            여행 만들기
          </Button>
          <div className={s.privacy}>
            <Notice tone="privacy" />
            <PolicyLink />
          </div>
        </div>
      )}
    </main>
  );
}
