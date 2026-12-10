import AddItem from "./AddItem";

// S-08 항목 추가 (/trips/[id]/items/new)
export default async function Page(props: PageProps<"/trips/[id]/items/new">) {
  const { id } = await props.params;
  return <AddItem tripId={id} />;
}
