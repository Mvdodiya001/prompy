import Link from "next/link";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import {
  browseHref,
  languageName,
  PAGE_SIZE,
  SORT_LABELS,
  SORTS,
  type BrowseQuery,
} from "@/lib/discovery/query";
import type { HubSummary, PromptType } from "@/lib/discovery/types";
import {
  listFilterOptions,
  listHubs,
  listPublicPrompts,
  samplesShown,
} from "@/lib/server/discovery";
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
  // Links keep the user's own choices but not the route's fixed values.
  const linkQuery = { filters: requested.filters, sort: query.sort };
  const { filters } = query;
  const hasFilters = Object.keys(requested.filters).length > 0;
  const title = fixedHub
    ? fixedHub.name
    : fixedType
      ? TYPE_TITLES[fixedType]
      : "Find your next useful prompt";
  const resultsLabel = page.total === 1 ? "prompt" : "prompts";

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
          {title}
          <em>.</em>
        </h1>
        <p>
          {fixedHub?.description ??
            "Browse task-ready ideas, inspect examples, and choose a starting point that fits."}
        </p>
      </section>

      {!fixedHub && hubs.length > 0 && (
        <nav className="site-shell hub-chips" aria-label="Browse by hub">
          <Link
            href={browseHref(basePath, linkQuery, { hub: undefined, cursor: undefined })}
            className={filters.hub ? "hub-chip" : "hub-chip active"}
            aria-current={filters.hub ? undefined : "page"}
          >
            All hubs
          </Link>
          {hubs.map((hub) => (
            <Link
              key={hub.slug}
              href={browseHref(basePath, linkQuery, { hub: hub.slug, cursor: undefined })}
              className={filters.hub === hub.slug ? "hub-chip active" : "hub-chip"}
              aria-current={filters.hub === hub.slug ? "page" : undefined}
            >
              {hub.name}
              <span>{hub.promptCount}</span>
            </Link>
          ))}
        </nav>
      )}

      <div className="site-shell browse-layout">
        <aside className="browse-sidebar">
          <div className="sidebar-heading">
            <span>FILTER THE ATLAS</span>
            <Link href={basePath}>Reset</Link>
          </div>
          <form action={basePath} className="filter-form">
            <label className="search-field">
              <Search size={18} aria-hidden="true" />
              <input
                name="q"
                type="search"
                maxLength={100}
                defaultValue={filters.q ?? ""}
                placeholder={fixedHub ? "Search this hub" : "Search titles and tags"}
                aria-label={fixedHub ? "Search this hub" : "Search prompts"}
              />
            </label>
            <label>
              Sort by
              <select name="sort" defaultValue={query.sort}>
                {SORTS.map((sort) => (
                  <option key={sort} value={sort}>
                    {SORT_LABELS[sort]}
                  </option>
                ))}
              </select>
            </label>
            {!fixedHub && (
              <label>
                Hub
                <select name="hub" defaultValue={filters.hub ?? ""}>
                  <option value="">All hubs</option>
                  {hubs.map((hub) => (
                    <option key={hub.slug} value={hub.slug}>
                      {hub.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Access
              <select name="access" defaultValue={filters.access ?? ""}>
                <option value="">Free & paid</option>
                <option value="free">Free</option>
                <option value="paid">Paid</option>
              </select>
            </label>
            {!fixedType && (
              <label>
                Format
                <select name="type" defaultValue={filters.type ?? ""}>
                  <option value="">All formats</option>
                  <option value="prompt">Prompts</option>
                  <option value="skill">Skills</option>
                  <option value="workflow">Workflows</option>
                </select>
              </label>
            )}
            <label>
              AI tool
              <select name="tool" defaultValue={filters.tool ?? ""}>
                <option value="">Any tool</option>
                {options.aiTools.map((tool) => (
                  <option key={tool.slug} value={tool.slug}>
                    {tool.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Language
              <select name="language" defaultValue={filters.language ?? ""}>
                <option value="">Any language</option>
                {options.languages.map((code) => (
                  <option key={code} value={code}>
                    {languageName(code)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tag
              <select name="tag" defaultValue={filters.tag ?? ""}>
                <option value="">Any tag</option>
                {options.tags.map((tag) => (
                  <option key={tag.slug} value={tag.slug}>
                    {tag.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="button button-dark">
              Show results <ArrowRight size={16} aria-hidden="true" />
            </button>
          </form>
        </aside>

        <div className="browse-results">
          <div className="results-top">
            <div aria-live="polite">
              <strong>{page.total}</strong> {resultsLabel}
              {page.total > PAGE_SIZE && ` · ${SORT_LABELS[query.sort].toLowerCase()} first`}
            </div>
            <span>
              {filters.q
                ? "Keyword match on titles, summaries and tags"
                : `Sorted by ${SORT_LABELS[query.sort].toLowerCase()}`}
            </span>
          </div>

          {page.prompts.length ? (
            <div className="prompt-grid">
              {page.prompts.map((prompt) => (
                <PromptCard key={prompt.id} prompt={prompt} />
              ))}
            </div>
          ) : page.total > 0 ? (
            <EmptyState
              title="This page is empty"
              description="The listing changed since this link was made. Start again from the first page."
              href={browseHref(basePath, linkQuery, { cursor: undefined })}
              action="First page"
            />
          ) : hasFilters ? (
            <EmptyState
              title="No matching prompts yet"
              description="Try fewer filters or a broader word, such as study, writing, or code."
              href={basePath}
              action="Clear filters"
            />
          ) : (
            <EmptyState
              title="Nothing published here yet"
              description="Published public prompts will appear here as soon as creators share them."
              href={fixedHub ? "/hubs" : undefined}
              action={fixedHub ? "See other hubs" : undefined}
            />
          )}

          {(page.prevCursor || page.hasPrevious || page.nextCursor) && (
            <nav className="pager" aria-label="Pages">
              {page.hasPrevious ? (
                <Link
                  href={browseHref(basePath, linkQuery, {
                    cursor: page.prevCursor ?? undefined,
                  })}
                  className="button button-outline"
                  rel="prev"
                >
                  <ArrowLeft size={16} aria-hidden="true" /> Previous
                </Link>
              ) : (
                <span />
              )}
              {page.hasPrevious && (
                <Link
                  href={browseHref(basePath, linkQuery, { cursor: undefined })}
                  className="text-link"
                >
                  First page
                </Link>
              )}
              {page.nextCursor ? (
                <Link
                  href={browseHref(basePath, linkQuery, { cursor: page.nextCursor })}
                  className="button button-dark"
                  rel="next"
                >
                  Next <ArrowRight size={16} aria-hidden="true" />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}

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
