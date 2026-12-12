import { BrowsePage } from "@/components/browse-page";
import { parseBrowseParams } from "@/lib/discovery/query";

export default async function Workflows({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <BrowsePage
      basePath="/workflows"
      query={parseBrowseParams(await searchParams)}
      fixedType="workflow"
    />
  );
}
