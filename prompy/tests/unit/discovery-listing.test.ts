import { describe, expect, it } from "vitest";
import {
  cardSelect,
  cursorWhere,
  filtersWhere,
  listingOrder,
  publicPromptWhere,
  toCard,
  type CardRow,
} from "@/lib/discovery/listing";

/** Every key in a (nested) Prisma select object. */
function selectKeys(select: object): string[] {
  return Object.entries(select).flatMap(([key, value]) =>
    value && typeof value === "object" ? [key, ...selectKeys(value)] : [key],
  );
}

const row: CardRow = {
  id: "0193b6a0-1c2d-7e3f-8a9b-0c1d2e3f4a5b",
  slug: "client-brief-decoder",
  type: "skill",
  access: "paid",
  priceMinor: 60000,
  currency: "INR",
  starCount: 3,
  publishedAt: new Date("2026-12-10T09:00:00Z"),
  isSeed: true,
  owner: {
    name: "Account Name",
    profile: { handle: "maya", displayName: "Maya Shah", isOfficial: false },
  },
  publishedRevision: {
    title: "Decode a client brief",
    summary: "See what's missing.",
    hub: { slug: "work", name: "Work & productivity", imageKey: "observatory.webp" },
    tags: [
      { tag: { name: "planning", kind: "topic" } },
      { tag: { name: "ChatGPT", kind: "ai_tool" } },
      { tag: { name: "brief", kind: "topic" } },
    ],
  },
};

describe("listing privacy", () => {
  it("never selects prompt text or the revision body", () => {
    const keys = selectKeys(cardSelect);
    for (const forbidden of ["body", "lockedPreview", "placeholders", "contentHash", "email"]) {
      expect(keys).not.toContain(forbidden);
    }
  });

  it("only matches public, published prompts with a published revision", () => {
    expect(publicPromptWhere(true)).toEqual({
      visibility: "public",
      status: "published",
      publishedRevisionId: { not: null },
      publishedAt: { not: null },
    });
    expect(publicPromptWhere(false)).toMatchObject({ isSeed: false });
  });

  it("builds cards with no field that could carry prompt text", () => {
    const card = toCard(row);
    expect(Object.keys(card).sort()).toEqual(
      ["access", "author", "currency", "hub", "id", "isSample", "priceMinor",
       "slug", "starCount", "summary", "tags", "title", "type"].sort(),
    );
    expect(card.tags).toEqual(["brief", "planning"]);
    expect(card.author).toEqual({
      handle: "maya",
      href: null,
      name: "Maya Shah",
      initials: "MS",
      official: false,
    });
    expect(card.hub?.image).toBe("/images/observatory.webp");
    expect(card.isSample).toBe(true);
  });

  it("credits a deleted owner without failing", () => {
    expect(toCard({ ...row, owner: null }).author.name).toBe("Former Prompy creator");
  });
});

describe("keyset pagination", () => {
  it("orders newest and most starred with a stable id tie-break", () => {
    expect(listingOrder("newest")).toEqual([{ publishedAt: "desc" }, { id: "asc" }]);
    expect(listingOrder("stars")).toEqual([{ starCount: "desc" }, { id: "asc" }]);
    expect(listingOrder("stars", true)).toEqual([{ starCount: "asc" }, { id: "desc" }]);
  });

  it("selects rows after and before a star cursor", () => {
    const id = row.id;
    expect(cursorWhere({ sort: "stars", direction: "after", key: 5, id })).toEqual({
      OR: [{ starCount: { lt: 5 } }, { starCount: 5, id: { gt: id } }],
    });
    expect(cursorWhere({ sort: "stars", direction: "before", key: 5, id })).toEqual({
      OR: [{ starCount: { gt: 5 } }, { starCount: 5, id: { lt: id } }],
    });
  });

  it("selects rows after a date cursor", () => {
    const key = "2026-12-10T09:00:00.000Z";
    expect(cursorWhere({ sort: "newest", direction: "after", key, id: row.id })).toEqual({
      OR: [
        { publishedAt: { lt: new Date(key) } },
        { publishedAt: new Date(key), id: { gt: row.id } },
      ],
    });
  });
});

describe("filters", () => {
  it("adds nothing without filters", () => {
    expect(filtersWhere({})).toEqual([]);
  });

  it("limits AI tool filters to ai_tool tags", () => {
    expect(filtersWhere({ tool: "chatgpt" })).toEqual([
      {
        publishedRevision: {
          is: { AND: [{ tags: { some: { tag: { slug: "chatgpt", kind: "ai_tool" } } } }] },
        },
      },
    ]);
  });
});
