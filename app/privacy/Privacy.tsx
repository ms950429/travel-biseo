"use client";

// S-12 개인정보 처리방침 (decisions.md D-043). 문구는 docs/개인정보처리방침.md "화면 문구"를 글자 그대로 쓴다.
// 문장 하나마다 줄을 바꾼다(디자인 시스템 문구 규칙).
import { useRouter } from "next/navigation";
import { Sentences } from "@/components/ds";
import { BackButton, TopBar } from "@/components/screen/TopBar";
import { goBack } from "@/lib/back";
import s from "./privacy.module.css";

type Section = { title: string; lines?: string[]; list?: string[]; after?: string[] };

const SECTIONS: Section[] = [
  {
    title: "1. 저장하는 정보",
    list: [
      "기기 익명 ID: 처음 열 때 이 기기에 만드는 무작위 번호예요. 누구인지 알 수 없고, 기기를 구분하는 데만 써요.",
      "기기 정보: 안드로이드·아이폰 구분, 홈 화면 아이콘으로 열었는지, 처음과 마지막으로 연 시각",
      "여행 정보: 국가, 출발일과 귀국일, 동반자, 여행 스타일, 여행 제목, 준비 항목과 체크 기록",
      "알림 정보: 알림을 켜면 받는 알림 주소(토큰), 여행별 알림 시각과 켜짐 여부, 보낸 알림 기록",
      "이용 기록: 어떤 화면을 열고 무엇을 눌렀는지. Google 애널리틱스가 기기 종류, 브라우저, 대략적인 지역을 함께 모아요.",
    ],
  },
  {
    title: "2. 쓰는 곳",
    list: [
      "내 여행에 맞는 준비 목록을 만들고 보여줘요.",
      "권장 날짜에 알림을 보내요.",
      "서비스 개선을 위해 이용 기록을 익명으로 분석해요.",
    ],
  },
  {
    title: "3. 보관 기간",
    lines: [
      "2027년 2월 28일까지 보관하고 모두 지워요.",
      "여행이나 항목을 지우면 화면에서는 바로 사라져요.",
      "분석용 기록은 위 날짜까지 남아요.",
      "Google 애널리틱스의 기기별 기록은 2개월 뒤 지워지고, 기기를 알 수 없는 합계만 남아요.",
    ],
  },
  {
    title: "4. 정보를 맡기는 곳",
    lines: ["서비스를 운영하기 위해 아래 회사에 정보를 맡겨요.", "대한민국 밖에 저장되는 정보는 서비스를 쓸 때 인터넷으로 보내져요."],
    list: [
      "Supabase: 서비스 기록 저장, 대한민국(서울)",
      "Vercel: 서비스 화면과 서버 운영, 대한민국(서울) 등",
      "Google(Firebase 클라우드 메시징): 알림 보내기, 미국 등",
      "Google(Google 애널리틱스): 이용 분석, 미국 등",
    ],
  },
  {
    title: "5. 기기에 저장하는 정보",
    lines: [
      '이 기기의 브라우저에 기기 익명 ID와 "홈 화면 추가 안내를 다시 보지 않기" 표시를 저장해요.',
      "알림을 켜면 알림 주소도 이 브라우저에 저장해요.",
      "Google 애널리틱스는 쿠키를 써요.",
      "브라우저 설정에서 이 사이트의 데이터를 지우면 함께 지워져요.",
    ],
  },
  {
    title: "6. 알림 끄기와 기록 지우기",
    list: [
      "알림은 알림 설정 화면에서 여행마다 끌 수 있어요.",
      "브라우저나 아이폰 설정에서 알림을 끄면 알림 주소를 더 이상 쓰지 않아요.",
      "브라우저에서 이 사이트의 데이터를 지우면 이 기기와 저장된 기록의 연결이 끊겨요.",
    ],
  },
  { title: "7. 바뀔 때", lines: ["처리방침이 바뀌면 이 화면에서 알려요."] },
];

function Lines({ lines }: { lines: string[] }) {
  return (
    <p className={s.p}>
      {lines.map((l, i) => (
        <span key={i}>
          {i ? <br /> : null}
          {l}
        </span>
      ))}
    </p>
  );
}

export default function Privacy() {
  const router = useRouter();
  return (
    <main className={s.screen}>
      <div className={s.inner}>
        <TopBar>
          <BackButton onClick={() => goBack(router, "/")} />
          <h1 className={s.title}>개인정보 처리방침</h1>
        </TopBar>
        <p className={s.date}>시행일: 2026년 12월 18일</p>
        <Lines lines={["여행비서는 이름, 연락처, 이메일을 받지 않아요.", "로그인도 없어요.", "서비스를 쓰는 동안 아래 정보만 저장해요."]} />
        {SECTIONS.map((sec) => (
          <section key={sec.title} className={s.section}>
            <h2 className={s.h2}>{sec.title}</h2>
            {sec.lines ? <Lines lines={sec.lines} /> : null}
            {sec.list ? (
              <ul className={s.ul}>
                {sec.list.map((t) => (
                  <li key={t}>
                    <Sentences text={t} />
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </div>
    </main>
  );
}
