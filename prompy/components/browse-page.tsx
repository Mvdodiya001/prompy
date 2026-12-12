import Link from "next/link";
import { browseHref, PAGE_SIZE, SORT_LABELS, type BrowseQuery } from "@/lib/discovery/query";
import type { HubSummary, PromptType } from "@/lib/discovery/types";
import {
  listFilterOptions,
  listHubs,
  listPublicPrompts,
  samplesShown,
} from "@/lib/server/discovery";
import { FilterForm } from "@/components/browse/filter-form";
import { HubChips } from "@/components/browse/hub-chips";
import { Pager } from "@/components/browse/pager";
import { PromptCard } from "@/components/prompt-card";
import { EmptyState } from "@/components/ui/empty-state";

const TYPE_TITLES: Record<PromptType, string> = {
  prompt: "Prompts",
  skill: "Skills",
  workflow: "Workflows",
};

/**
 * The shared listing for /explore, /hubs/[slug], /skills and /workflows.
 * `basePath` is where the filter form and page links point; `fixedHub` and
 * `fixedType` are set by the route and cannot be changed from the form.
 */
export async function BrowsePage({
  basePath,
  query: requested,
  fixedHub,
  fixedType,
}: {
  basePath: string;
  query: BrowseQuery;
  fixedHub?: HubSummary;
  fixedType?: PromptType;
}) {
  const query: BrowseQuery = {
    ...requested,
    filters: {
      ...requested.filters,
      ...(fixedHub ? { hub: fixedHub.slug } : {}),
      ...(fixedType ? { type: fixedType } : {}),
    },
  };
  const [page, hubs, options] = await Promise.all([
    listPublicPrompts(query),
    listHubs(),
    listFilterOptions(),
  ]);
  // Links and the form show the visitor's own choices, not the route's fixed ones.
  const chosen = requested.filters;
  const sort = query.sort;
  const heading = fixedHub?.name ?? (fixedType ? TYPE_TITLES[fixedType] : "Find your next useful prompt");

  return (
    <main>
      <section className="page-heading site-shell">
        {fixedHub ? (
          <nav aria-label="Breadcrumb" className="breadcrumb">
            <Link href="/explore">Explore</Link>
            <span aria-hidden="true">/</span>
            <Link href="/hubs">Hubs</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{fixedHub.name}</span>
          </nav>
        ) : (
          <span className="eyebrow">THE DISCOVERY INDEX</span>
        )}
        <h1>
          {heading}
          <em>.</em>
        </h1>
        <p>
          {fixedHub?.description ??
            "Browse task-ready ideas, inspect examples, and choose a starting point that fits."}
        </p>
      </section>

      {!fixedHub && hubs.length > 0 && (
        <HubChips
          hubs={hubs}
          basePath={basePath}
          filters={chosen}
          sort={sort}
          activeHub={chosen.hub}
        />
      )}

      <div className="site-shell browse-layout">
        <FilterForm
          basePath={basePath}
          filters={chosen}
          sort={sort}
          hubs={hubs}
          options={options}
          hubLocked={Boolean(fixedHub)}
          typeLocked={Boolean(fixedType)}
        />
        <div className="browse-results">
          <div className="results-top">
            <div aria-live="polite">
              <strong>{page.total}</strong> {page.total === 1 ? "prompt" : "prompts"}
              {page.total > PAGE_SIZE && ` · ${SORT_LABELS[sort].toLowerCase()} first`}
            </div>
            <span>
              {chosen.q
                ? "Keyword match on titles, summaries and tags"
                : `Sorted by ${SORT_LABELS[sort].toLowerCase()}`}
            </span>
          </div>

          {page.prompts.length ? (
            <div className="prompt-grid">
              {page.prompts.map((prompt) => (
                <PromptCard key={prompt.id} prompt={prompt} />
              ))}
            </div>
          ) : (
            <NoResults
              total={page.total}
              hasFilters={Object.keys(chosen).length > 0}
              basePath={basePath}
              firstPageHref={browseHref(basePath, { filters: chosen, sort })}
              inHub={Boolean(fixedHub)}
            />
          )}

          <Pager page={page} basePath={basePath} filters={chosen} sort={sort} />

          <p className="browse-footnote">
            Search here matches keywords only; meaning-based search is not set
            up yet. Star counts come from real stars.
            {samplesShown() &&
              " Cards marked Sample are seeded demo content, not real creator listings."}
          </p>
        </div>
      </div>
    </main>
  );
}

function NoResults({
  total,
  hasFilters,
  basePath,
  firstPageHref,
  inHub,
}: {
  total: number;
  hasFilters: boolean;
  basePath: string;
  firstPageHref: string;
  inHub: boolean;
}) {
  if (total > 0) {
    return (
      <EmptyState
        title="This page is empty"
        description="The listing changed since this link was made. Start again from the first page."
        href={firstPageHref}
        action="First page"
      />
    );
  }
  if (hasFilters) {
    return (
      <EmptyState
        title="No matching prompts yet"
        description="Try fewer filters or a broader word, such as study, writing, or code."
        href={basePath}
        action="Clear filters"
      />
    );
  }
  return (
    <EmptyState
      title="Nothing published here yet"
      description="Published public prompts will appear here as soon as creators share them."
      href={inHub ? "/hubs" : undefined}
      action={inHub ? "See other hubs" : undefined}
    />
  );
}
