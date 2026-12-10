"use client";

// 서비스를 열 때마다 기기를 등록·갱신한다(POST /api/devices, 개발 설계서 6장).
// 응답의 has_trips는 "/"에서 S-01을 보여줄지 홈으로 보낼지 정하는 데 쓴다.
// 등록이 끝나면 알림 권한을 확인해 구독을 맞춘다(개발 설계서 7장).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { getPlatform, isStandalone } from "@/lib/device";
import { syncSubscription } from "@/lib/notify";

export type DeviceState = { status: "pending" } | { status: "ready"; hasTrips: boolean } | { status: "error" };

const Ctx = createContext<{ state: DeviceState; markHasTrips: () => void }>({
  state: { status: "pending" },
  markHasTrips: () => {},
});
export const useDevice = () => useContext(Ctx).state;
/** 여행을 만든 뒤 부른다. 다시 "/"로 돌아와도 S-01 대신 홈으로 가게 한다. */
export const useMarkHasTrips = () => useContext(Ctx).markHasTrips;

// 한 번 연 동안 한 번만 보낸다(개발 모드에서 effect가 두 번 돌아도).
let registration: Promise<{ has_trips: boolean }> | null = null;
function registerDevice() {
  registration ??= api<{ has_trips: boolean }>("/api/devices", {
    method: "POST",
    body: { platform: getPlatform(), standalone: isStandalone() },
  });
  return registration;
}

export default function DeviceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DeviceState>({ status: "pending" });

  useEffect(() => {
    registerDevice().then(
      (r) => {
        setState((cur) => (cur.status === "ready" && cur.hasTrips ? cur : { status: "ready", hasTrips: r.has_trips }));
        syncSubscription().catch((e) => console.warn("[push sync]", e));
      },
      () => setState({ status: "error" }),
    );
  }, []);

  const markHasTrips = useCallback(() => setState({ status: "ready", hasTrips: true }), []);
  const value = useMemo(() => ({ state, markHasTrips }), [state, markHasTrips]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
