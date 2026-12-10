import TripList from "./TripList";

// S-06 전체 목록 (/trips/[id])
export default async function Page(props: PageProps<"/trips/[id]">) {
  const { id } = await props.params;
  return <TripList tripId={id} />;
}
