import { BrowsePage } from "@/components/browse-page";
import { parseBrowseParams } from "@/lib/discovery/query";

export default async function Explore({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <BrowsePage basePath="/explore" query={parseBrowseParams(await searchParams)} />;
}
