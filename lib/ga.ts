// GA4 (개발 설계서 8장, 기능명세서 6-1). 브라우저에서만 쓴다.
// gtag는 send_page_view: false로 두고, page_view를 직접 보낸다. page_title은 화면 번호(S-01~S-11), user_id는 device_id.
// NEXT_PUBLIC_GA_ID가 없으면 아무것도 보내지 않는다.
import { getDeviceId } from "./device-id";

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";

type W = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
let initialized = false;

function gtag(...args: unknown[]) {
  if (!GA_ID) return;
  const w = window as W;
  if (!initialized) {
    // gtag.js가 아직 안 불렸어도 dataLayer에 쌓아 두면 불린 뒤 차례로 보낸다.
    w.dataLayer = w.dataLayer || [];
    w.gtag =
      w.gtag ||
      function () {
        // gtag.js는 arguments 객체를 그대로 받는다.
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer!.push(arguments);
      };
    w.gtag("js", new Date());
    w.gtag("config", GA_ID, { send_page_view: false, user_id: getDeviceId() });
    initialized = true;
  }
  w.gtag!(...args);
}

/** 주소 → 화면 번호 (개발 설계서 6장 "화면 주소"). "/"는 S-01을 실제로 보여줄 때 따로 보낸다. */
export function screenOf(pathname: string): string | null {
  if (pathname === "/install") return "S-02";
  if (pathname === "/trips/new") return "S-03";
  if (pathname === "/home") return "S-05";
  if (pathname === "/trips") return "S-11";
  if (pathname === "/settings/alerts") return "S-10";
  if (/^\/trips\/[^/]+\/ready$/.test(pathname)) return "S-04";
  if (/^\/trips\/[^/]+\/items\/new$/.test(pathname)) return "S-08";
  if (/^\/trips\/[^/]+\/edit$/.test(pathname)) return "S-09";
  if (/^\/trips\/[^/]+$/.test(pathname)) return "S-06";
  if (/^\/items\/[^/]+$/.test(pathname)) return "S-07";
  return null;
}

export function pageView(screen: string) {
  gtag("event", "page_view", {
    page_title: screen,
    page_location: location.href,
    page_path: location.pathname,
  });
}

export function track(name: string, params: Record<string, unknown> = {}) {
  gtag("event", name, params);
}
