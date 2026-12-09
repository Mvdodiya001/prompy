import type { Resource } from "./types";

export type Filters = {
  query: string;
  types: string[];
  cats: string[];
  plats: string[];
  prices: string[];
  levels: string[];
  sort: string;
};

export type FilterKey = "types" | "cats" | "plats" | "prices" | "levels";

export const emptyFilters: Filters = {
  query: "",
  types: [],
  cats: [],
  plats: [],
  prices: [],
  levels: [],
  sort: "Trending",
};

export function filterResources(all: Resource[], filters: Filters): Resource[] {
  const query = filters.query.trim().toLowerCase();
  const matches = all.filter(
    (resource) =>
      (!query ||
        [
          resource.title,
          resource.description,
          resource.category,
          ...resource.tags,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query)) &&
      (!filters.types.length || filters.types.includes(resource.kind)) &&
      (!filters.cats.length || filters.cats.includes(resource.category)) &&
      (!filters.plats.length ||
        filters.plats.some((platform) =>
          resource.platforms.includes(platform),
        )) &&
      (!filters.prices.length ||
        filters.prices.includes(resource.price ? "Paid" : "Free")) &&
      (!filters.levels.length || filters.levels.includes(resource.difficulty)),
  );

  return matches.sort((a, b) =>
    filters.sort === "Most popular"
      ? b.uses - a.uses
      : filters.sort === "Highest rated"
        ? b.rating - a.rating
        : filters.sort === "Recently added"
          ? b.added - a.added
          : filters.sort === "Price"
            ? a.price - b.price
            : b.uses * b.rating - a.uses * a.rating,
  );
}
