import type { Resource } from "@/lib/data";
export const resourcePlate = (r: Resource) => {
  const i = [
    "research-architect",
    "full-stack-developer",
    "creative-director",
    "productivity-master",
    "cybersecurity-analyst",
    "business-strategist",
  ].indexOf(r.slug);
  return i < 0 ? null : [0, 1, 2, 3, 4, 5][i];
};

export const artworkIndex = (category: string) =>
  (
    ({
      Coding: 0,
      Research: 1,
      Writing: 2,
      Design: 2,
      Productivity: 3,
      Business: 5,
      Education: 1,
      Cybersecurity: 0,
      Automation: 4,
    }) as Record<string, number>
  )[category] ?? 0;
