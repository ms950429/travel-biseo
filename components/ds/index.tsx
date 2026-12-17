// 디자인 시스템 컴포넌트 (docs/design-system/components/bundle.js를 TSX로 옮김).
// 이름, props, 클래스 이름, 마크업은 원본 그대로 둔다. 스타일은 app/bundle.css.
// 필요한 화면을 만들 때마다 원본에서 하나씩 옮겨 더한다.
import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";
import { ICONS, LOGO_MINT, LOGO_NAVY } from "./paths";

/** 두 문장 이상이면 문장 사이에서 줄을 바꾼다(글자는 그대로, decisions.md D-034). ". " 뒤에서 나눈다 */
export function Sentences({ text }: { text: string }) {
  const parts = text.split(/(?<=\.) /);
  return (
    <>
      {parts.map((t, i) => (
        <span key={i}>
          {i ? <br /> : null}
          {t}
        </span>
      ))}
    </>
  );
}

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
        (이름·연락처 같은 개인정보는 받지 않아요.)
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

/* ---------- 배지 ---------- */
const BADGE: Record<string, string> = {
  day: "badge-day",
  today: "badge-today",
  past: "badge-past",
  late: "badge-past",
  done: "badge-done",
  live: "badge-live",
  ended: "badge-end",
};
export function Badge(p: { tone?: "day" | "today" | "past" | "late" | "done" | "live" | "ended"; children?: ReactNode }) {
  return <span className={cx("badge", BADGE[p.tone || "day"])}>{p.children}</span>;
}

/* ---------- 입력칸 ---------- */
// 원본 props에 type·min·max·onClick을 더했다(decisions.md D-012: 날짜는 휴대폰 기본 달력).
export function Input(p: {
  label?: string;
  value?: string;
  onChange?: (value: string) => void;
  state?: "default" | "focus" | "error" | "disabled";
  aux?: ReactNode;
  icon?: string;
  message?: ReactNode;
  placeholder?: string;
  id?: string;
  type?: string;
  min?: string;
  max?: string;
  onClick?: (e: MouseEvent<HTMLInputElement>) => void;
}) {
  const state = p.state || "default";
  const id = p.id || "in-" + (p.label || "").replace(/\s/g, "");
  return (
    <div className="field">
      {p.label ? (
        <label className="lab" htmlFor={id}>
          {p.label}
        </label>
      ) : null}
      <div className={cx("inp", state === "focus" && "focus", state === "error" && "err", state === "disabled" && "dis")}>
        <input
          id={id}
          type={p.type}
          min={p.min}
          max={p.max}
          value={p.value ?? ""}
          readOnly={!p.onChange}
          disabled={state === "disabled"}
          placeholder={p.placeholder}
          aria-invalid={state === "error" ? "true" : undefined}
          onChange={p.onChange && ((e) => p.onChange!(e.target.value))}
          onClick={p.onClick}
        />
        {p.aux ? <span className="aux">{p.aux}</span> : null}
        {p.icon ? <Icon name={p.icon} size={18} /> : null}
      </div>
      {p.message ? <div className={state === "error" ? "err-t" : "help-t"}>{p.message}</div> : null}
    </div>
  );
}

/* ---------- 국가 선택 ---------- */
const COUNTRY_OPTIONS = ["일본", "중국", "베트남", "미국", "인도네시아"];
// 원본 props에 onBaliChange를 더했다(decisions.md D-013).
export function CountryChoice(p: {
  label?: string;
  value?: string | null;
  onChange?: (country: string) => void;
  bali?: boolean;
  onBaliChange?: (bali: boolean) => void;
}) {
  return (
    <div className="field">
      <div className="lab">{p.label || "어디로 가세요?"}</div>
      <div className="ctry" role="radiogroup" aria-label="국가">
        {COUNTRY_OPTIONS.map((c) => {
          const on = c === p.value;
          return (
            <button key={c} type="button" role="radio" aria-checked={on} className={cx("ctry-o", on && "on")} onClick={() => p.onChange && p.onChange(c)}>
              {c}
              <span className="mark">{on ? <CheckMark size={14} /> : null}</span>
            </button>
          );
        })}
      </div>
      {p.value === "인도네시아" ? (
        <label className="sub-check">
          <input
            type="checkbox"
            className="sr-only"
            checked={!!p.bali}
            onChange={(e) => p.onBaliChange && p.onBaliChange(e.target.checked)}
          />
          <span className={cx("cb", p.bali && "on")}>{p.bali ? <CheckMark /> : null}</span>발리에도 가요
        </label>
      ) : null}
    </div>
  );
}

/* ---------- 선택 칩 ---------- */
export function OptionChips(p: {
  label: string;
  hint?: string;
  options: readonly string[];
  value?: string | readonly string[] | null;
  multiple?: boolean;
  onChange?: (option: string) => void;
}) {
  const multiple = !!p.multiple;
  const value = p.value || (multiple ? [] : null);
  return (
    <div className="field">
      <div className="lab">
        {p.label}
        {p.hint ? <span className="lab-hint">{p.hint}</span> : null}
      </div>
      <div className="opts" role={multiple ? "group" : "radiogroup"} aria-label={p.label}>
        {p.options.map((o) => {
          const on = multiple ? (value as readonly string[]).indexOf(o) >= 0 : value === o;
          return (
            <button key={o} type="button" role={multiple ? "checkbox" : "radio"} aria-checked={on} className={cx("opt", on && "on")} onClick={() => p.onChange && p.onChange(o)}>
              {multiple && on ? <Icon name="check" size={14} strokeWidth={3} /> : null}
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- 준비 항목 한 줄 ---------- */
export function ChecklistItem(p: {
  title: string;
  why?: string | null;
  status?: "upcoming" | "today" | "past" | "late" | "done";
  date?: string;
  due?: string;
  mode?: "normal" | "select" | "readonly" | "preview";
  selected?: boolean;
  custom?: boolean;
  onToggle?: () => void;
  onOpen?: () => void;
  onSelect?: () => void;
}) {
  let status = p.status || "upcoming";
  if (status === "late") status = "past";
  const date = p.date || p.due;
  const mode = p.mode || "normal";
  const done = status === "done";
  let box: ReactNode;
  if (mode === "preview") {
    box = null;
  } else if (mode === "select") {
    box = (
      <span className={cx("selm", p.selected && "on")} role="checkbox" aria-checked={!!p.selected} aria-label={p.title + " 선택"}>
        {p.selected ? <CheckMark size={14} /> : null}
      </span>
    );
  } else {
    box = (
      <button
        type="button"
        className="cb-hit"
        role="checkbox"
        aria-checked={done}
        aria-disabled={mode === "readonly" ? "true" : undefined}
        aria-label={p.title + " 완료"}
        onClick={(e) => {
          e.stopPropagation();
          if (mode !== "readonly" && p.onToggle) p.onToggle();
        }}
      >
        <span className={cx("cb", done && "on", mode === "readonly" && "ro")}>{done ? <CheckMark /> : null}</span>
      </button>
    );
  }
  const end: ReactNode[] = [];
  if (status === "today") end.push(<Badge key="b" tone="today">오늘 할 일</Badge>);
  if (status === "past") end.push(<Badge key="b" tone="past">이전 할 일</Badge>);
  if (done) end.push(<Badge key="b" tone="done">완료</Badge>);
  if (status === "past" && date) end.push(<span key="d" className="due">{date}</span>);
  return (
    <div
      className={cx("item", done && "done", mode === "select" && p.selected && "sel", mode === "readonly" && "ro", mode === "preview" && "item-pv")}
      onClick={mode === "preview" ? undefined : mode === "select" ? p.onSelect : p.onOpen}
    >
      {box}
      <div className="item-body">
        <div className="item-title">
          {p.title}
          {p.custom ? <span className="tag-custom">직접 추가</span> : null}
        </div>
        {p.why ? <div className="why">{mode === "preview" ? <Sentences text={p.why} /> : p.why}</div> : null}
      </div>
      <div className="item-end">{end}</div>
    </div>
  );
}

/* ---------- 알림 켜기 안내 카드 ---------- */
export function NotificationPrompt(p: {
  state?: "off" | "blocked" | "ios" | "unsupported";
  time?: string;
  /** blocked일 때만 쓴다. 홈 화면 아이콘으로 연 아이폰이면 아이폰 설정에서 켜는 순서를 보여준다(decisions.md D-031) */
  iphone?: boolean;
  onAction?: () => void;
}) {
  const state = p.state || "off";
  if (state === "blocked") {
    return (
      <div className="prompt">
        <div className="prompt-h">
          <span className="ico ico-danger">
            <Icon name="bellOff" size={18} />
          </span>
          <div>
            <div className="prompt-t">알림이 차단돼 있어요</div>
            <div className="prompt-d">
              이 기기에서는 여행비서가 다시 물어볼 수 없어요.
              <br />
              {p.iphone ? "아이폰 설정에서 직접 켜 주세요." : "브라우저에서 직접 켜 주세요."}
            </div>
          </div>
        </div>
        {p.iphone ? (
          <ol className="steps">
            <li>
              아이폰 <b>설정</b>을 열어요
            </li>
            <li>
              <b>알림 → 여행비서</b>를 눌러요
            </li>
            <li>
              <b>알림 허용</b>을 켜요
            </li>
          </ol>
        ) : (
          <ol className="steps">
            <li>
              주소창 왼쪽 <b>사이트 정보</b>를 눌러요
            </li>
            <li>
              <b>권한 → 알림</b>을 눌러요
            </li>
            <li>
              <b>허용</b>으로 바꿔요
            </li>
          </ol>
        )}
      </div>
    );
  }
  if (state === "unsupported") {
    // 웹 푸시를 받을 수 없는 브라우저(카카오톡 등 앱 안 브라우저). 버튼은 없다(decisions.md D-032)
    return (
      <div className="prompt">
        <div className="prompt-h">
          <span className="ico ico-danger">
            <Icon name="bellOff" size={18} />
          </span>
          <div>
            <div className="prompt-t">이 브라우저에서는 알림을 받을 수 없어요</div>
            <div className="prompt-d">Chrome으로 열어 주세요.</div>
          </div>
        </div>
      </div>
    );
  }
  if (state === "ios") {
    return (
      <div className="prompt">
        <div className="prompt-h">
          <span className="ico ico-navy">
            <Icon name="share" size={16} />
          </span>
          <div>
            <div className="prompt-t">아이폰은 홈 화면 아이콘으로 열어야 알림을 받아요</div>
            <div className="prompt-d">홈 화면에 추가한 여행비서 아이콘으로 열면 알림을 켤 수 있어요.</div>
          </div>
        </div>
        <Button variant="secondary" full onClick={p.onAction}>
          추가하는 방법 보기
        </Button>
      </div>
    );
  }
  return (
    <div className="prompt">
      <div className="prompt-h">
        <span className="ico">
          <Icon name="bell" size={18} />
        </span>
        <div>
          <div className="prompt-t">챙길 날에 알려드릴까요?</div>
          <div className="prompt-d">
            {"권장 날짜 " + (p.time || "오전 9시") + "에 알려드려요."}
            <br />
            못 끝낸 일은 다음에 다시 알려드려요.
          </div>
        </div>
      </div>
      <Button full onClick={p.onAction}>
        알림 켜기
      </Button>
    </div>
  );
}

/* ---------- 확인 팝업 ---------- */
export function Dialog(p: {
  message: ReactNode;
  detail?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm?: () => void;
  onCancel?: () => void;
  inline?: boolean;
}) {
  return (
    <div className={cx("scrim", p.inline ? "scrim-inline" : "scrim-fixed")}>
      <div className="dlg" role="dialog" aria-modal="true">
        <p>
          {p.message}
          {p.detail ? <small>{p.detail}</small> : null}
        </p>
        <div className="btns">
          {p.cancelLabel ? (
            <Button variant="secondary" onClick={p.onCancel}>
              {p.cancelLabel}
            </Button>
          ) : null}
          <Button variant={p.danger ? "danger" : "primary"} onClick={p.onConfirm}>
            {p.confirmLabel || "확인"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ---------- 칩 ---------- */
export function Chip(p: { tone?: "teal" | "past" | "late"; children?: ReactNode }) {
  return <span className={cx("chip", p.tone === "past" || p.tone === "late" ? "chip-warn" : "chip-teal")}>{p.children}</span>;
}

/* ---------- 세그먼트 ---------- */
export function Segment<V extends string>(p: {
  label?: string;
  value: V;
  options: readonly { value: V; label: string; count?: number }[];
  onChange?: (value: V) => void;
}) {
  return (
    <div className="seg" role="tablist" aria-label={p.label}>
      {p.options.map((o) => {
        const on = o.value === p.value;
        return (
          <button key={o.value} type="button" role="tab" aria-selected={on} className={on ? "on" : ""} onClick={() => p.onChange && p.onChange(o.value)}>
            {o.label}
            {o.count != null ? <span className="seg-n">{o.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- 날짜 묶음 ---------- */
export function DateGroup(p: {
  date: string;
  dday?: string | null;
  done: number;
  total: number;
  today?: boolean;
  past?: boolean;
  open?: boolean;
  onToggle?: () => void;
  children?: ReactNode;
}) {
  const open = p.open !== false;
  return (
    <div className="tg-wrap">
      <button type="button" className={cx("tg", "tg-btn", p.past && "past")} aria-expanded={open} onClick={p.onToggle}>
        <span className="tg-l">
          <span className="tg-d">{p.date}</span>
          {p.today ? <Badge tone="today">오늘</Badge> : null}
          {p.dday ? <span className="tg-date">{"출발 " + p.dday}</span> : null}
        </span>
        <span className="tg-r">
          <span className="tg-n">{p.done + "/" + p.total + " 완료"}</span>
          <span className="tg-ch">
            <Icon name={open ? "chevronUp" : "chevronDown"} size={18} strokeWidth={2.4} />
          </span>
        </span>
      </button>
      {open && p.children ? <div className="stack-8">{p.children}</div> : null}
    </div>
  );
}

/* ---------- 진행률 ---------- */
export function Progress(p: { done: number; total: number }) {
  const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
  return (
    <div>
      <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <i style={{ width: pct + "%" }} />
      </div>
      <div className="prog-txt">
        <b>{pct + "%"}</b>
        <span>{p.done + "/" + p.total + " 완료"}</span>
      </div>
    </div>
  );
}

/* ---------- 여행 카드 ---------- */
export function TripCard(p: {
  title: string;
  dates: string;
  companion?: string;
  dday: string;
  done: number;
  total: number;
  today?: number;
  past?: number;
  late?: number;
  next?: string | null;
  onOpen?: () => void;
  children?: ReactNode;
}) {
  const past = p.past || p.late;
  return (
    <div className="trip">
      <div className="trip-top">
        <div>
          <div className="trip-name">{p.title}</div>
          <div className="trip-sub">{p.dates + (p.companion ? " · " + p.companion : "")}</div>
        </div>
        <Badge tone="day">{p.dday}</Badge>
      </div>
      <Progress done={p.done} total={p.total} />
      <div className="trip-foot">
        <div className="chips">
          {p.today ? <Chip>{"오늘 할 일 " + p.today + "개"}</Chip> : null}
          {past ? <Chip tone="past">{"이전 할 일 " + past + "개"}</Chip> : null}
        </div>
        <button type="button" className="link-more" onClick={p.onOpen}>
          전체 목록
          <Icon name="chevronRight" size={16} strokeWidth={2.4} />
        </button>
      </div>
      {p.children ? (
        <div className="stack-8">{p.children}</div>
      ) : p.next ? (
        <div className="trip-empty">
          오늘은 챙길 게 없어요.
          <br />
          {"다음 할 일은 " + p.next + "이에요."}
        </div>
      ) : (
        <div className="trip-empty">준비할 것을 모두 챙겼어요.</div>
      )}
    </div>
  );
}

/* ---------- 홈 헤더 ---------- */
export function Header(p: { trips: number; today: number; past?: number; onTrips?: () => void; onSettings?: () => void }) {
  return (
    <div className="hdr">
      <div className="hdr-top">
        <Logo height={28} />
        <div className="hdr-act">
          <button type="button" className="icon-btn" aria-label="여행 리스트" onClick={p.onTrips}>
            <Icon name="list" size={22} />
          </button>
          <button type="button" className="icon-btn" aria-label="알림 설정" onClick={p.onSettings}>
            <Icon name="settings" size={22} />
          </button>
        </div>
      </div>
      <div className="hdr-sum">
        <span className="nw">
          진행 중인 여행 <b>{p.trips + "개"}</b>
        </span>
        {" · "}
        <span className="nw">
          오늘 할 일 <b>{p.today + "개"}</b>
        </span>
        {p.past ? " · " : null}
        {p.past ? (
          <span className="nw">
            이전 할 일 <b>{p.past + "개"}</b>
          </span>
        ) : null}
      </div>
    </div>
  );
}

/* ---------- 인앱 배너 ---------- */
export function InAppBanner(p: { trip: string; count?: number; past?: number; onOpen?: () => void }) {
  return (
    <button type="button" className="banner" onClick={p.onOpen}>
      <span className="ico">
        <Icon name="bell" size={18} />
      </span>
      <span className="txt">
        <b className="nw">{p.trip}</b>
        {" · "}
        {p.count ? <span className="nw">{"오늘 할 일 " + p.count + "개" + (p.past ? "," : "가 있어요.")}</span> : null}
        {p.count && p.past ? " " : null}
        {p.past ? <span className="nw">{"이전 할 일 " + p.past + "개가 있어요."}</span> : null}
      </span>
      <span className="banner-go">
        <Icon name="chevronRight" size={16} strokeWidth={2.4} />
      </span>
    </button>
  );
}

/* ---------- 빈 화면 ---------- */
export function EmptyState(p: { title: string; text?: ReactNode; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-t">{p.title}</div>
      {p.text ? <div className="empty-d">{p.text}</div> : null}
      {p.children ? <div className="empty-a">{p.children}</div> : null}
    </div>
  );
}

/* ---------- 여행 리스트 줄 ---------- */
export function TripRow(p: {
  title: string;
  sub: ReactNode;
  status?: "live" | "ended";
  editing?: boolean;
  onOpen?: () => void;
  onDelete?: () => void;
}) {
  const ended = p.status === "ended";
  const body = (
    <div className="trip-row-b">
      <div className="trip-name">{p.title}</div>
      <div className="trip-sub">{p.sub}</div>
    </div>
  );
  const badge = <Badge tone={ended ? "ended" : "live"}>{ended ? "지난 여행" : "진행 중"}</Badge>;
  if (p.editing) {
    return (
      <div className={cx("trip-row", "editing", ended && "ended")}>
        {body}
        {badge}
        <Button variant="text-danger" onClick={p.onDelete} aria-label={p.title + " 삭제"}>
          삭제
        </Button>
      </div>
    );
  }
  return (
    <button type="button" className={cx("trip-row", ended && "ended")} onClick={p.onOpen}>
      {body}
      {badge}
    </button>
  );
}

/* ---------- 토글 ---------- */
export function Toggle(p: { checked?: boolean; disabled?: boolean; label?: string; onChange?: (checked: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!p.checked}
      aria-label={p.label}
      disabled={p.disabled}
      className={cx("tgl", p.checked && "on")}
      onClick={() => p.onChange && p.onChange(!p.checked)}
    />
  );
}

/* ---------- 알림 시각 ---------- */
function hourLabel(hh: number): string {
  return (hh < 12 ? "오전 " : "오후 ") + (hh % 12 === 0 ? 12 : hh % 12) + "시";
}
export function TimeSelect(p: { value?: number; disabled?: boolean; label?: string; onChange?: (hour: number) => void }) {
  const hours = Array.from({ length: 24 }, (_, i) => i);
  return (
    <label className={cx("sel-box", p.disabled && "dis")}>
      <span className="sr">{p.label || "알림 시각"}</span>
      <select value={p.value == null ? 9 : p.value} disabled={p.disabled} onChange={(e) => p.onChange && p.onChange(Number(e.target.value))}>
        {hours.map((hh) => (
          <option key={hh} value={hh}>
            {hourLabel(hh)}
          </option>
        ))}
      </select>
      <Icon name="chevronDown" size={16} />
    </label>
  );
}

/* ---------- 알림 설정 줄 ---------- */
export function AlertSettingRow(
  p:
    | { kind: "permission"; permission: "granted" | "denied" }
    | { kind?: undefined; trip: string; on: boolean; hour: number; locked?: boolean; onToggle?: (on: boolean) => void; onHour?: (hour: number) => void },
) {
  if (p.kind === "permission") {
    const ok = p.permission === "granted";
    return (
      <div className="set-row">
        <div>
          <div className="set-t">이 기기의 알림</div>
          <div className="set-d">{ok ? "브라우저에서 알림을 허용했어요" : "브라우저에서 알림이 차단돼 있어요"}</div>
        </div>
        <span className={cx("perm", ok ? "ok" : "no")}>
          <Icon name={ok ? "check" : "bellOff"} size={16} strokeWidth={2.6} />
          {ok ? "허용됨" : "차단됨"}
        </span>
      </div>
    );
  }
  return (
    <div className="set-row">
      <div className="set-b">
        <div className="set-t">{p.trip}</div>
        <div className="set-d">
          {p.on ? (
            <>
              <span className="nw">오늘 할 일이 있는 날,</span> <span className="nw">하루 한 번</span>
            </>
          ) : (
            "알림 꺼짐"
          )}
        </div>
      </div>
      <div className="set-c">
        <TimeSelect value={p.hour} disabled={!p.on || p.locked} label={p.trip + " 알림 시각"} onChange={p.onHour} />
        <Toggle checked={p.on} disabled={p.locked} label={p.trip + " 알림"} onChange={p.onToggle} />
      </div>
    </div>
  );
}

/* ---------- 홈 화면 추가 안내 (S-02, bundle.js HomeScreenGuide) ---------- */
export function HomeScreenGuide(p: { onSkip?: () => void; onDone?: () => void }) {
  return (
    <div className="guide">
      <div className="guide-t">홈 화면에 추가해 주세요</div>
      <p className="help-t">아이폰은 홈 화면에 추가한 여행비서 아이콘으로 열어야 알림을 받을 수 있어요.</p>
      <ol className="steps">
        <li>
          브라우저의 <b>공유</b> 버튼 <Icon name="share" size={14} />을 눌러요
        </li>
        <li>
          <b>홈 화면에 추가</b>를 눌러요
        </li>
        <li>
          홈 화면에 생긴 <b>여행비서 아이콘</b>으로 다시 열어요
        </li>
      </ol>
      <Button variant="text" onClick={p.onSkip || p.onDone}>
        알림 없이 웹에서 계속하기
      </Button>
    </div>
  );
}
