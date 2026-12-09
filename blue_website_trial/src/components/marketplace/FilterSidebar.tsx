"use client";

import { categories, platforms } from "@/lib/data";
import type { FilterKey, Filters } from "@/lib/catalog/filterResources";

type FilterSidebarProps = {
  filterOpen: boolean;
  filters: Filters;
  clear: () => void;
  toggle: (key: FilterKey, value: string) => void;
};

export function FilterSidebar({
  filterOpen,
  filters,
  clear,
  toggle,
}: FilterSidebarProps) {
  return (
    <aside className={"filters " + (filterOpen ? "mobile-open" : "")}>
      <div className="filter-head">
        <strong>Refine your search</strong>
        <button onClick={clear}>Clear all</button>
      </div>
      {(
        [
          ["Resource type", "types", ["Prompt", "Skill", "Workflow"]],
          ["Category", "cats", categories],
          ["AI platform", "plats", platforms],
          ["Price", "prices", ["Free", "Paid"]],
          ["Difficulty", "levels", ["Beginner", "Intermediate", "Advanced"]],
        ] as [
          string,
          "types" | "cats" | "plats" | "prices" | "levels",
          string[],
        ][]
      ).map(([title, key, items]) => (
        <fieldset key={title}>
          <legend>{title}</legend>
          {items.map((item) => (
            <label key={item}>
              <input
                type="checkbox"
                checked={filters[key].includes(item)}
                onChange={() => toggle(key, item)}
              />
              <span>{item}</span>
            </label>
          ))}
        </fieldset>
      ))}
    </aside>
  );
}
