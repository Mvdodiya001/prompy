import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  browseHref,
  decodeCursor,
  encodeCursor,
  MAX_QUERY_LENGTH,
  parseBrowseParams,
  type BrowseCursor,
} from "@/lib/discovery/query";

const id = "0193b6a0-1c2d-7e3f-8a9b-0c1d2e3f4a5b";
const token = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

describe("cursor encoding", () => {
  it("round-trips newest and star cursors in both directions", () => {
    const cursors: BrowseCursor[] = [
      { sort: "newest", direction: "after", key: "2026-12-10T09:05:00.000Z", id },
      { sort: "newest", direction: "before", key: "2026-12-10T09:05:00.000Z", id },
      { sort: "stars", direction: "after", key: 42, id },
      { sort: "stars", direction: "before", key: 0, id },
    ];
    for (const cursor of cursors) {
      const encoded = encodeCursor(cursor);
      assert.match(encoded, /^[A-Za-z0-9_-]+$/);
      assert.deepEqual(decodeCursor(encoded), cursor);
    }
  });

  const rejected: [string, string | undefined][] = [
    ["missing", undefined],
    ["not base64", "!!!"],
    ["not JSON", Buffer.from("hello").toString("base64url")],
    ["wrong shape", token({ a: 1 })],
    ["bad sort", token(["x", "a", 1, id])],
    ["bad id", token(["s", "a", 1, "1; drop table"])],
    ["negative stars", token(["s", "a", -1, id])],
    ["fractional stars", token(["s", "a", 1.5, id])],
    ["bad date", token(["n", "a", "yesterday", id])],
    ["star key on newest", token(["n", "a", 3, id])],
    ["too long", "a".repeat(201)],
  ];
  for (const [label, value] of rejected) {
    it(`rejects a ${label} cursor`, () => assert.equal(decodeCursor(value), null));
  }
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
    assert.deepEqual(query, {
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
      new URLSearchParams(
        "hub=Not A Slug&type=video&access=gratis&sort=random&language=12&tag=a--b",
      ),
    );
    assert.deepEqual(query, { filters: {}, sort: "newest", cursor: null });
  });

  it("ignores repeated parameters and caps the search length", () => {
    const query = parseBrowseParams({ hub: ["a", "b"], q: "x".repeat(500) });
    assert.equal(query.filters.hub, undefined);
    assert.equal(query.filters.q?.length, MAX_QUERY_LENGTH);
  });

  it("discards a cursor made for a different sort", () => {
    const encoded = encodeCursor({ sort: "stars", direction: "after", key: 3, id });
    assert.equal(parseBrowseParams({ cursor: encoded }).cursor, null);
    assert.notEqual(parseBrowseParams({ cursor: encoded, sort: "stars" }).cursor, null);
  });
});

describe("browseHref", () => {
  it("keeps filters, leaves out the default sort and empty values", () => {
    const query = { filters: { hub: "work", q: "notes" }, sort: "newest" as const };
    assert.equal(browseHref("/explore", query), "/explore?hub=work&q=notes");
    assert.equal(
      browseHref("/explore", query, { hub: undefined, cursor: "abc" }),
      "/explore?q=notes&cursor=abc",
    );
    assert.equal(browseHref("/explore", { filters: {}, sort: "stars" }), "/explore?sort=stars");
    assert.equal(browseHref("/explore", { filters: {}, sort: "newest" }), "/explore");
  });
});
