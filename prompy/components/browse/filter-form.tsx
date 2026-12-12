import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import {
  languageName,
  SORT_LABELS,
  SORTS,
  type BrowseFilters,
  type BrowseSort,
} from "@/lib/discovery/query";
import type { BrowseFilterOptions, HubSummary } from "@/lib/discovery/types";

/**
 * The sidebar search and filter form. It is a plain GET form, so every choice
 * ends up in the URL. `hubLocked` and `typeLocked` hide the controls a route
 * already fixes (hub pages, /skills, /workflows).
 */
export function FilterForm({
  basePath,
  filters,
  sort,
  hubs,
  options,
  hubLocked,
  typeLocked,
}: {
  basePath: string;
  filters: BrowseFilters;
  sort: BrowseSort;
  hubs: HubSummary[];
  options: BrowseFilterOptions;
  hubLocked: boolean;
  typeLocked: boolean;
}) {
  return (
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
            placeholder={hubLocked ? "Search this hub" : "Search titles and tags"}
            aria-label={hubLocked ? "Search this hub" : "Search prompts"}
          />
        </label>
        <Select label="Sort by" name="sort" value={sort}>
          {SORTS.map((value) => (
            <option key={value} value={value}>
              {SORT_LABELS[value]}
            </option>
          ))}
        </Select>
        {!hubLocked && (
          <Select label="Hub" name="hub" value={filters.hub} anyLabel="All hubs">
            {hubs.map((hub) => (
              <option key={hub.slug} value={hub.slug}>
                {hub.name}
              </option>
            ))}
          </Select>
        )}
        <Select label="Access" name="access" value={filters.access} anyLabel="Free & paid">
          <option value="free">Free</option>
          <option value="paid">Paid</option>
        </Select>
        {!typeLocked && (
          <Select label="Format" name="type" value={filters.type} anyLabel="All formats">
            <option value="prompt">Prompts</option>
            <option value="skill">Skills</option>
            <option value="workflow">Workflows</option>
          </Select>
        )}
        <Select label="AI tool" name="tool" value={filters.tool} anyLabel="Any tool">
          {options.aiTools.map((tool) => (
            <option key={tool.slug} value={tool.slug}>
              {tool.name}
            </option>
          ))}
        </Select>
        <Select label="Language" name="language" value={filters.language} anyLabel="Any language">
          {options.languages.map((code) => (
            <option key={code} value={code}>
              {languageName(code)}
            </option>
          ))}
        </Select>
        <Select label="Tag" name="tag" value={filters.tag} anyLabel="Any tag">
          {options.tags.map((tag) => (
            <option key={tag.slug} value={tag.slug}>
              {tag.name}
            </option>
          ))}
        </Select>
        <button type="submit" className="button button-dark">
          Show results <ArrowRight size={16} aria-hidden="true" />
        </button>
      </form>
    </aside>
  );
}

function Select({
  label,
  name,
  value,
  anyLabel,
  children,
}: {
  label: string;
  name: string;
  value?: string;
  /** Text of the empty "no filter" option; omit when a value is always chosen. */
  anyLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <label>
      {label}
      <select name={name} defaultValue={value ?? ""}>
        {anyLabel && <option value="">{anyLabel}</option>}
        {children}
      </select>
    </label>
  );
}
