// 익명 기기 ID (기능명세서 F-01, 개발 설계서 3장 devices).
// 첫 방문 때 만들어 localStorage에 두고, 모든 서버 요청(X-Device-Id)과 GA4 user_id에 같은 값을 쓴다.
// 브라우저에서만 쓴다.

const KEY = "device_id";
let memory: string | null = null; // localStorage를 쓸 수 없는 환경(비공개 창 등)에서 이번 방문 동안만 쓴다

export function getDeviceId(): string {
  if (memory) return memory;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return (memory = saved);
    const created = crypto.randomUUID();
    localStorage.setItem(KEY, created);
    return (memory = created);
  } catch {
    return (memory ??= crypto.randomUUID());
  }
}
