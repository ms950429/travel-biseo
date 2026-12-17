// FCM HTTP v1 발송 (개발 설계서 7장).
// Web Crypto만 쓴다. 매시 발송 API(Next.js Route Handler)에서 돈다(decisions.md D-022, Edge Function은 쓰지 않는다).

export type ServiceAccount = { project_id: string; client_email: string; private_key: string };

export type WebPushMessage = {
  token: string;
  title: string;
  body: string; // 두 줄이면 \n으로 잇는다
  link: string; // https 절대 주소
};

export type SendResult =
  | { ok: true; name: string }
  | { ok: false; status: number; errorCode?: string; message: string; unregistered: boolean };

const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

function b64url(input: ArrayBuffer | Uint8Array | string): string {
  const bytes =
    typeof input === "string" ? new TextEncoder().encode(input) : input instanceof Uint8Array ? input : new Uint8Array(input);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function importPrivateKey(pem: string): Promise<CryptoKey> {
  const body = pem.replace(/-----(BEGIN|END) PRIVATE KEY-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
}

let cached: { token: string; exp: number } | null = null;

export async function getAccessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.exp - 60 > now) return cached.token;

  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({ iss: sa.client_email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 }),
  );
  const key = await importPrivateKey(sa.private_key);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${header}.${claims}`));
  const jwt = `${header}.${claims}.${b64url(sig)}`;

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
  });
  if (!res.ok) throw new Error(`Google OAuth token error ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: json.access_token, exp: now + json.expires_in };
  return json.access_token;
}

export async function sendWebPush(sa: ServiceAccount, msg: WebPushMessage): Promise<SendResult> {
  const accessToken = await getAccessToken(sa);
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        token: msg.token,
        webpush: {
          // 휴대폰이 절전 중이어도 바로 보여 주도록 높은 중요도로 보낸다 (decisions.md D-027)
          headers: { Urgency: "high" },
          notification: { title: msg.title, body: msg.body },
          fcm_options: { link: msg.link },
        },
      },
    }),
  });
  const json = (await res.json().catch(() => ({}))) as {
    name?: string;
    error?: { message?: string; status?: string; details?: { errorCode?: string }[] };
  };
  if (res.ok && json.name) return { ok: true, name: json.name };
  const errorCode = json.error?.details?.find((d) => d.errorCode)?.errorCode ?? json.error?.status;
  return {
    ok: false,
    status: res.status,
    errorCode,
    message: json.error?.message ?? `HTTP ${res.status}`,
    unregistered: errorCode === "UNREGISTERED" || res.status === 404,
  };
}

export function parseServiceAccount(raw: string | undefined): ServiceAccount {
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set");
  const sa = JSON.parse(raw) as ServiceAccount;
  if (!sa.project_id || !sa.client_email || !sa.private_key) throw new Error("FIREBASE_SERVICE_ACCOUNT is missing fields");
  return sa;
}
