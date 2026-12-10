import TripsScreen from "./TripsScreen";

// S-11 여행 리스트 (/trips, 지난 여행 탭은 /trips?tab=ended)
export default async function Page(props: PageProps<"/trips">) {
  const { tab } = await props.searchParams;
  return <TripsScreen initialTab={tab === "ended" ? "ended" : "live"} />;
}
