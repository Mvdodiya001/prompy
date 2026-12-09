"use client";

import { useEffect, useMemo, useState } from "react";
import type { Resource } from "@/lib/data";
import {
  emptyFilters,
  filterResources,
  type FilterKey,
  type Filters,
} from "@/lib/catalog/filterResources";

export function useMarketplaceFilters(all: Resource[], route: string) {
  const preset =
    route === "/prompts"
      ? "Prompt"
      : route === "/skills"
        ? "Skill"
        : route === "/workflows"
          ? "Workflow"
          : "";

  const [filters, setFilters] = useState<Filters>({
    ...emptyFilters,
    types: preset ? [preset] : [],
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setFilters({
      ...emptyFilters,
      query: params.get("q") || "",
      cats: params.get("category") ? [params.get("category")!] : [],
      types: preset ? [preset] : [],
    });
  }, [route, preset]);

  const toggle = (key: FilterKey, value: string) =>
    setFilters((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((item) => item !== value)
        : [...current[key], value],
    }));

  const clear = () => setFilters({ ...emptyFilters, query: filters.query });
  const filtered = useMemo(() => filterResources(all, filters), [all, filters]);
  const active = [
    ...filters.types,
    ...filters.cats,
    ...filters.plats,
    ...filters.prices,
    ...filters.levels,
  ];

  return { preset, filters, setFilters, toggle, clear, filtered, active };
}
