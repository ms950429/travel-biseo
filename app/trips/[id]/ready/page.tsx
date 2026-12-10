import Ready from "./Ready";

// S-04 목록 준비 완료 (/trips/[id]/ready)
export default async function Page(props: PageProps<"/trips/[id]/ready">) {
  const { id } = await props.params;
  return <Ready tripId={id} />;
}
