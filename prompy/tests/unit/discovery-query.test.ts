import { describe, expect, it } from "vitest";
import {
  browseHref,
  decodeCursor,
  encodeCursor,
  MAX_QUERY_LENGTH,
  parseBrowseParams,
  type BrowseCursor,
} from "@/lib/discovery/query";

const id = "0193b6a0-1c2d-7e3f-8a9b-0c1d2e3f4a5b";

describe("cursor encoding", () => {
  it("round-trips newest and star cursors in both directions", () => {
    const cursors: BrowseCursor[] = [
      { sort: "newest", direction: "after", key: "2026-12-10T09:05:00.000Z", id },
      { sort: "newest", direction: "before", key: "2026-12-10T09:05:00.000Z", id },
      { sort: "stars", direction: "after", key: 42, id },
      { sort: "stars", direction: "before", key: 0, id },
    ];
    for (const cursor of cursors) {
      const token = encodeCursor(cursor);
      expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(decodeCursor(token)).toEqual(cursor);
    }
  });

  it.each([
    ["missing", undefined],
    ["not base64", "!!!"],
    ["not JSON", btoa("hello")],
    ["wrong shape", btoa(JSON.stringify({ a: 1 }))],
    ["bad sort", btoa(JSON.stringify(["x", "a", 1, id]))],
    ["bad id", btoa(JSON.stringify(["s", "a", 1, "1; drop table"]))],
    ["negative stars", btoa(JSON.stringify(["s", "a", -1, id]))],
    ["fractional stars", btoa(JSON.stringify(["s", "a", 1.5, id]))],
    ["bad date", btoa(JSON.stringify(["n", "a", "yesterday", id]))],
    ["star key on newest", btoa(JSON.stringify(["n", "a", 3, id]))],
    ["too long", "a".repeat(201)],
  ])("rejects a %s cursor", (_label, token) => {
    expect(decodeCursor(token?.replace(/=+$/, ""))).toBeNull();
  });
});

describe("parseBrowseParams", () => {
  it("keeps valid filters and the sort", () => {
    const query = parseBrowseParams({
      q: "  exam notes ",
      hub: "students",
      type: "skill",
      access: "paid",
      tag: "active-recall",
      tool: "chatgpt",
      language: "en",
      sort: "stars",
    });
    expect(query).toEqual({
      filters: {
        q: "exam notes",
        hub: "students",
        type: "skill",
        access: "paid",
        tag: "active-recall",
        tool: "chatgpt",
        language: "en",
      },
      sort: "stars",
      cursor: null,
    });
  });

  it("drops unknown or malformed values instead of failing", () => {
    const query = parseBrowseParams(
      new URLSearchParams("hub=Not A Slug&type=video&access=gratis&sort=random&language=12&tag=a--b"),
    );
    expect(query).toEqual({ filters: {}, sort: "newest", cursor: null });
  });

  it("ignores repeated parameters and caps the search length", () => {
    const query = parseBrowseParams({ hub: ["a", "b"], q: "x".repeat(500) });
    expect(query.filters.hub).toBeUndefined();
    expect(query.filters.q).toHaveLength(MAX_QUERY_LENGTH);
  });

  it("discards a cursor made for a different sort", () => {
    const token = encodeCursor({ sort: "stars", direction: "after", key: 3, id });
    expect(parseBrowseParams({ cursor: token }).cursor).toBeNull();
    expect(parseBrowseParams({ cursor: token, sort: "stars" }).cursor).not.toBeNull();
  });
});

describe("browseHref", () => {
  it("keeps filters, leaves out the default sort and empty values", () => {
    const query = { filters: { hub: "work", q: "notes" }, sort: "newest" as const };
    expect(browseHref("/explore", query)).toBe("/explore?hub=work&q=notes");
    expect(browseHref("/explore", query, { hub: undefined, cursor: "abc" })).toBe(
      "/explore?q=notes&cursor=abc",
    );
    expect(browseHref("/explore", { filters: {}, sort: "stars" })).toBe("/explore?sort=stars");
    expect(browseHref("/explore", { filters: {}, sort: "newest" })).toBe("/explore");
  });
});
