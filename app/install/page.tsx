import Install from "./Install";

// S-02 홈 화면 추가 안내 (/install, 아이폰)
export default async function Page(props: PageProps<"/install">) {
  const sp = await props.searchParams;
  return <Install fromCard={sp.from === "card"} />;
}
