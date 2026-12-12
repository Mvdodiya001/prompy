import { notFound } from "next/navigation";
import { BrowsePage } from "@/components/browse-page";
import { parseBrowseParams } from "@/lib/discovery/query";
import { getHub } from "@/lib/server/discovery";

export default async function HubPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const hub = await getHub(slug);
  if (!hub) notFound();
  return (
    <BrowsePage
      basePath={`/hubs/${hub.slug}`}
      query={parseBrowseParams(await searchParams)}
      fixedHub={hub}
    />
  );
}
