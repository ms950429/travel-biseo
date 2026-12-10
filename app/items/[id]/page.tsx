import ItemScreen from "./ItemScreen";

// S-07 항목 상세 (/items/[id]?from=home|list)
export default async function Page(props: PageProps<"/items/[id]">) {
  const { id } = await props.params;
  const { from } = await props.searchParams;
  return <ItemScreen itemId={id} from={from === "list" ? "list" : "home"} />;
}
