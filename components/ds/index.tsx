// 디자인 시스템 컴포넌트 (docs/design-system/components/bundle.js를 TSX로 옮김).
// 이름, props, 클래스 이름, 마크업은 원본 그대로 둔다. 스타일은 app/bundle.css.
// 필요한 화면을 만들 때마다 원본에서 하나씩 옮겨 더한다.
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ICONS, LOGO_MINT, LOGO_NAVY } from "./paths";

export function cx(...args: (string | false | null | undefined)[]): string {
  return args.filter(Boolean).join(" ");
}

/* ---------- 아이콘 ---------- */
export function Icon(p: { name: string; size?: number; strokeWidth?: number; className?: string }) {
  const size = p.size || 20;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={p.strokeWidth || 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={p.className}
    >
      {(ICONS[p.name] || []).map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

export function CheckMark(p: { size?: number; color?: string }) {
  return (
    <svg width={p.size || 16} height={p.size || 16} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 8.5l3.2 3.2L13 4.8"
        stroke={p.color || "#fff"}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---------- 로고 (원본 SVG 경로 그대로) ---------- */
export function Logo(p: { height?: number; className?: string }) {
  const height = p.height || 28;
  return (
    <svg
      viewBox="0 0 1692 720"
      height={height}
      width={Math.round((height * 1692) / 720)}
      role="img"
      aria-label="여행비서"
      className={cx("ts-logo", p.className)}
    >
      <path fill="#143253" fillRule="evenodd" d={LOGO_NAVY} />
      <path fill="#21aea7" fillRule="evenodd" d={LOGO_MINT} />
    </svg>
  );
}

/* ---------- 캐릭터 ---------- */
export function Character(p: { size?: number; src: string; className?: string }) {
  const size = p.size || 164;
  const w = Math.round((size * 300) / 369);
  return (
    <div className={cx("char", p.className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.src} alt="" width={w} height={size} />
      <div className="ground" style={{ width: Math.round(w * 0.85) }} />
    </div>
  );
}

/* ---------- 버튼 ---------- */
type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
  variant?: "primary" | "secondary" | "danger" | "text" | "text-danger";
  size?: "sm";
  full?: boolean;
  loading?: boolean;
  pressed?: boolean;
  icon?: string;
  className?: string;
  children?: ReactNode;
};

export function Button(p: ButtonProps) {
  const { variant = "primary", size, full, loading, pressed, children, className, icon, ...rest } = p;
  if (variant === "text" || variant === "text-danger") {
    return (
      <button type="button" {...rest} className={cx("btn-text", variant === "text-danger" && "danger", className)}>
        {icon ? <Icon name={icon} size={16} /> : null}
        {children}
      </button>
    );
  }
  return (
    <button
      type="button"
      {...rest}
      className={cx("btn", "btn-" + variant, size === "sm" && "btn-sm", full && "btn-full", pressed && "pressed", className)}
      aria-busy={loading ? "true" : undefined}
    >
      {loading ? <span className="spin" aria-hidden="true" /> : icon ? <Icon name={icon} size={18} /> : null}
      {children}
    </button>
  );
}

/* ---------- 안내 ---------- */
export function Notice(p: { tone?: "warn" | "error" | "privacy"; title?: ReactNode; children?: ReactNode }) {
  if (p.tone === "privacy")
    return (
      <p className="privacy">
        서비스 개선을 위해 이용 기록을 익명으로 분석해요.
        <br />
        (개인정보는 받지 않아요.)
      </p>
    );
  if (p.tone === "error")
    return (
      <div className="notice-error" role="alert">
        <b>{p.title || "저장하지 못했어요."}</b>
        <br />
        {p.children || "다시 시도해 주세요."}
      </div>
    );
  return (
    <div className="notice-warn">
      <b>{p.title}</b>
      {p.children ? <br /> : null}
      {p.children}
    </div>
  );
}
