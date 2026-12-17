import Link from "next/link";
import s from "./policylink.module.css";

/** S-12 개인정보 처리방침으로 가는 작은 글자 링크. S-01 맨 아래와 S-10 맨 아래에 둔다(decisions.md D-043) */
export function PolicyLink() {
  return (
    <Link href="/privacy" className={s.link}>
      개인정보 처리방침
    </Link>
  );
}
