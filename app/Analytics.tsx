"use client";

// GA4 불러오기와 화면 이동마다 page_view 보내기 (개발 설계서 8장).
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { GA_ID, initGa, pageView, screenOf } from "@/lib/ga";

export default function Analytics() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  // config를 dataLayer에 먼저 넣고 나서 gtag.js를 부른다(lib/ga.ts initGa 설명).
  useEffect(() => {
    initGa();
    setReady(true);
  }, []);

  useEffect(() => {
    const screen = screenOf(pathname);
    if (screen) pageView(screen);
  }, [pathname]);

  if (!GA_ID || !ready) return null;
  return <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />;
}
