// GA4 (개발 설계서 8장, 기능명세서 6-1). 브라우저에서만 쓴다.
// gtag는 send_page_view: false로 두고, page_view를 직접 보낸다. page_title은 화면 번호(S-01~S-12), user_id는 device_id.
// NEXT_PUBLIC_GA_ID가 없으면 아무것도 보내지 않는다.
import { getDeviceId } from "./device-id";

export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";

type W = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
let initialized = false;

/**
 * dataLayer에 set·js·config(send_page_view: false, user_id)를 넣는다.
 * gtag.js가 불리기 전에 해야 한다. 이 명령 없이 gtag.js가 먼저 불리면 기본 설정으로 page_view를 저절로 보내고 user_id도 빠진다.
 */
export function initGa() {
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
    const userId = getDeviceId();
    // set을 js보다 먼저 넣어야 한다. 이 측정 ID의 Google 태그는 js 명령(gtm.js) 때 스스로 config를 하고
    // 뒤에 오는 config는 중복으로 무시해서, config의 send_page_view: false가 듣지 않는다(2026-12-10 확인).
    w.gtag("set", { send_page_view: false, user_id: userId });
    w.gtag("js", new Date());
    w.gtag("config", GA_ID, { send_page_view: false, user_id: userId });
    initialized = true;
  }
}

function gtag(...args: unknown[]) {
  if (!GA_ID) return;
  initGa();
  (window as W).gtag!(...args);
}

/** 주소 → 화면 번호 (개발 설계서 6장 "화면 주소"). "/"는 S-01을 실제로 보여줄 때 따로 보낸다. */
export function screenOf(pathname: string): string | null {
  if (pathname === "/install") return "S-02";
  if (pathname === "/trips/new") return "S-03";
  if (pathname === "/home") return "S-05";
  if (pathname === "/trips") return "S-11";
  if (pathname === "/settings/alerts") return "S-10";
  if (pathname === "/privacy") return "S-12";
  if (/^\/trips\/[^/]+\/ready$/.test(pathname)) return "S-04";
  if (/^\/trips\/[^/]+\/items\/new$/.test(pathname)) return "S-08";
  if (/^\/trips\/[^/]+\/edit$/.test(pathname)) return "S-09";
  if (/^\/trips\/[^/]+$/.test(pathname)) return "S-06";
  if (/^\/items\/[^/]+$/.test(pathname)) return "S-07";
  return null;
}

export function pageView(screen: string) {
  // 그 화면에서 보내는 다른 이벤트(item_check 등)에도 페이지 제목이 화면 번호로 붙게 한다(기능명세서 6-1).
  gtag("set", { page_title: screen });
  gtag("event", "page_view", {
    page_title: screen,
    page_location: location.href,
    page_path: location.pathname,
  });
}

export function track(name: string, params: Record<string, unknown> = {}) {
  gtag("event", name, params);
}
