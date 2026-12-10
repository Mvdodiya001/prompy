import { LibraryPage } from "@/components/library-page";

export default async function Library({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { tab } = await searchParams;
  const allowed = [
    "private",
    "starred",
    "purchased",
    "drafts",
    "published",
  ] as const;
  const initialTab =
    typeof tab === "string" && allowed.includes(tab as (typeof allowed)[number])
      ? (tab as (typeof allowed)[number])
      : "private";
  return <LibraryPage initialTab={initialTab} />;
}
