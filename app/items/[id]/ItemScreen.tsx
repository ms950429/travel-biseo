"use client";

// S-07 항목 상세 (기능명세서 F-08, 4장 12·17·18번)
// "완료로 표시"는 화면 이동 없이 완료로 바꾸고, 삭제하면 들어온 화면(S-05 또는 S-06)으로 돌아간다.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Dialog, Notice, Sentences } from "@/components/ds";
import { BackButton, TopBar } from "@/components/screen/TopBar";
import { api, ApiError } from "@/lib/api";
import { goBack } from "@/lib/back";
import { saveCheck } from "@/lib/checks";
import { departLabel, formatKoreanDate } from "@/lib/dates";
import { track } from "@/lib/ga";
import { eulReul } from "@/lib/josa";
import type { ItemDetail } from "@/lib/types";
import { LoadFailed } from "@/components/screen/LoadFailed";
import s from "./item.module.css";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

export default function ItemScreen({ itemId, from }: { itemId: string; from: "home" | "list" }) {
  const router = useRouter();
  const [data, setData] = useState<ItemDetail | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    api<ItemDetail>(`/api/items/${itemId}`).then(
      (d) => {
        setData(d);
        track("item_view", { trip_id: d.trip.trip_id, item_id: itemId, from });
      },
      (e) => {
        if (e instanceof ApiError && e.status === 404) router.replace("/home");
        else {
          console.error("[item]", e);
          setLoadFailed(true);
        }
      },
    );
  }, [itemId, from, router]);

  if (!data)
    return (
      <main className={s.screen}>
        {loadFailed ? (
          <div className={s.inner}>
            <LoadFailed />
          </div>
        ) : null}
      </main>
    );
  const { trip, item, today } = data;
  const fallback = from === "list" ? `/trips/${trip.trip_id}` : "/home";

  const fail = () => {
    setFailed(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  async function toggle() {
    if (busy.current) return;
    busy.current = true;
    const next = !item.checked;
    const apply = (v: boolean) => setData((d) => d && { ...d, item: { ...d.item, checked: v } });
    apply(next);
    try {
      await saveCheck(itemId, next, "detail");
      setFailed(false);
    } catch (e) {
      console.warn("[check]", e);
      apply(!next);
      fail();
    } finally {
      busy.current = false;
    }
  }

  async function remove() {
    if (busy.current) return;
    busy.current = true;
    setConfirming(false);
    try {
      const r = await api<{ deleted: { item_id: string; trip_id: string; source: string }[] }>("/api/items/delete", {
        method: "POST",
        body: { item_ids: [itemId] },
      });
      for (const d of r.deleted) track("item_delete", { trip_id: d.trip_id, item_id: d.item_id, item_source: d.source, screen: "detail" });
      goBack(router, fallback);
    } catch (e) {
      console.warn("[delete]", e);
      fail();
      busy.current = false;
    }
  }

  // 상태 배지: 지난 여행은 완료 여부만(4장 7번)
  let badge: ReactNode = null;
  if (item.checked) badge = <Badge tone="done">완료</Badge>;
  else if (!trip.ended && item.rec_date < today) badge = <Badge tone="past">이전 할 일</Badge>;
  else if (!trip.ended && item.rec_date === today) badge = <Badge tone="today">오늘 할 일</Badge>;

  return (
    <main className={s.screen}>
      <div className={s.inner}>
        <TopBar>
          <BackButton onClick={() => goBack(router, fallback)} />
          <span className={s.tripName}>{trip.title}</span>
        </TopBar>

        {failed ? <Notice tone="error" /> : null}

        <div className={s.head}>
          <div className={s.tags}>
            {item.custom ? <span className="tag-custom">직접 추가</span> : null}
            {badge}
          </div>
          <h1 className={s.name}>{item.name}</h1>
        </div>

        <div className={s.dateBox}>
          <div className={s.dateLab}>권장 날짜</div>
          <div className={s.dateVal}>
            {formatKoreanDate(item.rec_date)}
            {trip.ended ? null : <span> {departLabel(trip.depart_date, item.rec_date)}</span>}
          </div>
        </div>

        {!item.custom && item.what ? (
          <div className={s.why}>
            <div className={s.whyT}>무엇인가요</div>
            <p className={s.whyP}><Sentences text={item.what} /></p>
          </div>
        ) : null}

        {!item.custom && item.why ? (
          <div className={s.why}>
            <div className={s.whyT}>왜 지금 챙겨야 하나요</div>
            <p className={s.whyP}><Sentences text={item.why} /></p>
          </div>
        ) : null}

        {!item.custom && item.link ? (
          <a
            className={s.link}
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track("official_link_click", { trip_id: trip.trip_id, item_id: itemId, country: trip.country })}
          >
            공식 안내 보기
            <span className={s.host}>{hostOf(item.link)}</span>
          </a>
        ) : null}

        <div className={s.grow} />

        {trip.ended ? null : (
          <div className={s.actions}>
            {item.checked ? (
              <Button variant="secondary" full onClick={toggle}>
                완료 취소
              </Button>
            ) : (
              <Button full icon="check" onClick={toggle}>
                완료로 표시
              </Button>
            )}
            <Button variant="danger" full onClick={() => setConfirming(true)}>
              목록에서 삭제
            </Button>
          </div>
        )}
      </div>

      {confirming ? (
        <Dialog
          danger
          message={`${item.name}${eulReul(item.name)} 목록에서 삭제할까요?`}
          cancelLabel="취소"
          confirmLabel="삭제"
          onCancel={() => setConfirming(false)}
          onConfirm={remove}
        />
      ) : null}
    </main>
  );
}
