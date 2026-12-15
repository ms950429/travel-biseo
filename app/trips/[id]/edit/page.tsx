import EditTrip from "./EditTrip";

// S-09 여행 정보 수정 (/trips/[id]/edit)
export default async function Page(props: PageProps<"/trips/[id]/edit">) {
  const { id } = await props.params;
  return <EditTrip tripId={id} />;
}
