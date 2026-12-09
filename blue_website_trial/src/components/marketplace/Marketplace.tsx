"use client";

import { useState } from "react";
import {
  ChevronDown,
  Filter,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useMarketplaceFilters } from "@/hooks/useMarketplaceFilters";
import type { Resource } from "@/lib/data";

import { Art } from "@/components/art/Art";
import { ResourceCard } from "@/components/resource/ResourceCard";
import { FilterSidebar } from "./FilterSidebar";

export function Marketplace({
  all,
  saved,
  onSave,
  route,
}: {
  all: Resource[];
  saved: string[];
  onSave: (slug: string) => void;
  route: string;
}) {
  const { preset, filters, setFilters, toggle, clear, filtered, active } =
    useMarketplaceFilters(all, route);
  const [filterOpen, setFilterOpen] = useState(false);
  const [visible, setVisible] = useState(9);
  const heading = preset ? preset + "s" : "Explore the archive";
  return (
    <>
      <section className="listing-hero page-wrap">
        <div className="listing-intro">
          <span className="small-label">THE MARKETPLACE</span>
          <h1>
            {heading}
            <em>.</em>
          </h1>
          <p>
            {preset
              ? "Discover thoughtfully crafted " +
                preset.toLowerCase() +
                "s for the work ahead."
              : "An ever-growing collection of ideas, methods and tools. Find your next useful discovery."}
          </p>
        </div>
        <Art index={preset === "Skill" ? 0 : preset === "Workflow" ? 4 : 1} />
      </section>
      <div className="page-wrap listing-search">
        <div className="market-search">
          <Search size={19} />
          <input
            placeholder="Search by name, category or idea"
            aria-label="Search marketplace"
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
          />
          {filters.query && (
            <button
              aria-label="Clear search"
              onClick={() => setFilters({ ...filters, query: "" })}
            >
              <X size={16} />
            </button>
          )}
        </div>
        <div className="type-tabs">
          {["All", "Prompt", "Skill", "Workflow"].map((t) => (
            <button
              key={t}
              className={
                (t === "All" && !filters.types.length) ||
                filters.types.includes(t)
                  ? "active"
                  : ""
              }
              onClick={() =>
                setFilters({ ...filters, types: t === "All" ? [] : [t] })
              }
            >
              {t === "All" ? "All resources" : t + "s"}
            </button>
          ))}
        </div>
      </div>
      <div className="page-wrap marketplace-layout">
        <FilterSidebar
          filterOpen={filterOpen}
          filters={filters}
          clear={clear}
          toggle={toggle}
        />
        <div className="results">
          <div className="results-toolbar">
            <span>
              <b>{filtered.length}</b> resources found
            </span>
            <button
              className="mobile-filter"
              onClick={() => setFilterOpen(!filterOpen)}
            >
              <Filter size={16} /> Filters
            </button>
            <label>
              Sort by{" "}
              <select
                value={filters.sort}
                onChange={(e) =>
                  setFilters({ ...filters, sort: e.target.value })
                }
              >
                {[
                  "Trending",
                  "Most popular",
                  "Highest rated",
                  "Recently added",
                  "Price",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
          {active.length > 0 && (
            <div className="active-filters">
              {active.map((x, i) => (
                <button
                  key={x + i}
                  onClick={() => {
                    const key = (
                      ["types", "cats", "plats", "prices", "levels"] as const
                    ).find((k) => filters[k].includes(x));
                    if (key) toggle(key, x);
                  }}
                >
                  {x}
                  <X size={13} />
                </button>
              ))}
              <button className="clear-link" onClick={clear}>
                Clear filters
              </button>
            </div>
          )}
          {filtered.length ? (
            <>
              <div className="resource-grid marketplace-grid">
                {filtered.slice(0, visible).map((r) => (
                  <ResourceCard
                    key={r.slug}
                    resource={r}
                    saved={saved.includes(r.slug)}
                    onSave={onSave}
                  />
                ))}
              </div>
              {visible < filtered.length && (
                <button
                  className="button-outline load-more"
                  onClick={() => setVisible(visible + 6)}
                >
                  Load more resources <ChevronDown size={17} />
                </button>
              )}
            </>
          ) : (
            <div className="empty-state">
              <SlidersHorizontal size={32} />
              <h3>No resources in this part of the archive.</h3>
              <p>Try another search or remove a filter.</p>
              <button className="button" onClick={clear}>
                Clear all filters
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
