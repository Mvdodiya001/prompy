import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { browseHref, type BrowseFilters, type BrowseSort } from "@/lib/discovery/query";
import type { BrowsePageData } from "@/lib/discovery/types";

/** Previous / First page / Next links. Plain links, so paging works without JavaScript. */
export function Pager({
  page,
  basePath,
  filters,
  sort,
}: {
  page: Pick<BrowsePageData, "hasPrevious" | "prevCursor" | "nextCursor">;
  basePath: string;
  filters: BrowseFilters;
  sort: BrowseSort;
}) {
  if (!page.hasPrevious && !page.nextCursor) return null;
  const hrefFor = (cursor?: string | null) =>
    browseHref(basePath, { filters, sort }, { cursor: cursor ?? undefined });
  return (
    <nav className="pager" aria-label="Pages">
      {page.hasPrevious ? (
        <Link href={hrefFor(page.prevCursor)} className="button button-outline" rel="prev">
          <ArrowLeft size={16} aria-hidden="true" /> Previous
        </Link>
      ) : (
        <span />
      )}
      {page.hasPrevious && (
        <Link href={hrefFor()} className="text-link">
          First page
        </Link>
      )}
      {page.nextCursor ? (
        <Link href={hrefFor(page.nextCursor)} className="button button-dark" rel="next">
          Next <ArrowRight size={16} aria-hidden="true" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
