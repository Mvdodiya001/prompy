import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LIMITS } from "@/lib/drafts/limits";
import { parseDraft } from "@/lib/drafts/validation";

const ok = (input: unknown) => {
  const result = parseDraft(input);
  assert.ok(result.ok, JSON.stringify(!result.ok && result.errors));
  return result.values;
};
const errors = (input: unknown) => {
  const result = parseDraft(input);
  assert.ok(!result.ok, "expected validation errors");
  return result.errors;
};

describe("parseDraft", () => {
  it("needs only a title to save a draft", () => {
    const values = ok({ title: "  My prompt " });
    assert.equal(values.title, "My prompt");
    assert.equal(values.access, "free");
    assert.equal(values.priceMinor, null);
    assert.equal(values.language, "en");
    assert.equal(values.hubSlug, null);
  });

  it("rejects a missing or blank title", () => {
    assert.ok(errors({}).title);
    assert.ok(errors({ title: "   " }).title);
    assert.ok(errors(null).title);
  });

  it("enforces text limits that match the database", () => {
    assert.ok(errors({ title: "x".repeat(LIMITS.title + 1) }).title);
    assert.ok(errors({ title: "t", body: "x".repeat(LIMITS.body + 1) }).body);
    assert.ok(errors({ title: "t", summary: "x".repeat(LIMITS.summary + 1) }).summary);
    ok({ title: "x".repeat(LIMITS.title), body: "x".repeat(LIMITS.body) });
  });

  it("requires a valid price only for paid prompts", () => {
    assert.equal(ok({ title: "t", access: "free", price: "abc" }).priceMinor, null);
    assert.equal(ok({ title: "t", access: "paid", price: "250" }).priceMinor, 25000);
    for (const price of ["", "0", "12.5", "-1", "1000000"]) {
      assert.ok(errors({ title: "t", access: "paid", price }).price, price);
    }
  });

  it("treats anything but 'paid' as free", () => {
    assert.equal(ok({ title: "t", access: "gold" }).access, "free");
  });

  it("limits tags and AI tools and normalises them", () => {
    const many = Array.from({ length: LIMITS.tags + 1 }, (_, i) => `tag ${i}`);
    assert.ok(errors({ title: "t", tags: many }).tags);
    assert.ok(errors({ title: "t", tags: ["x".repeat(LIMITS.tagLength + 1)] }).tags);
    assert.ok(errors({ title: "t", aiTools: Array(LIMITS.aiTools + 1).fill(0).map((_, i) => `t${i}`) }).aiTools);
    assert.deepEqual(ok({ title: "t", tags: ["A b", "a-b"] }).tags, [{ name: "A b", slug: "a-b" }]);
  });

  it("checks hub and language shape", () => {
    assert.ok(errors({ title: "t", hub: "Not A Slug" }).hub);
    assert.ok(errors({ title: "t", language: "english!" }).language);
    assert.equal(ok({ title: "t", hub: "students", language: "hi" }).hubSlug, "students");
  });

  it("does not let a sample input or tool float without an example output", () => {
    assert.ok(errors({ title: "t", exampleInput: "notes" }).exampleOutput);
    assert.ok(errors({ title: "t", exampleModel: "ChatGPT" }).exampleOutput);
    ok({ title: "t", exampleInput: "notes", exampleOutput: "result", exampleModel: "ChatGPT" });
  });

  it("ignores wrong types instead of throwing", () => {
    const values = ok({ title: "t", body: 5, tags: "nope", aiTools: [1, "Claude"], summary: {} });
    assert.equal(values.body, "");
    assert.deepEqual(values.tags, []);
    assert.deepEqual(values.aiTools, [{ name: "Claude", slug: "claude" }]);
  });

  it("answers an object or null price with a price error instead of throwing", () => {
    for (const price of [{ toString: null }, { a: 1 }, null, [1], true]) {
      assert.ok(errors({ title: "t", access: "paid", price }).price);
    }
    assert.equal(ok({ title: "t", access: "paid", price: 250 }).priceMinor, 25000);
  });

  it("refuses the same name in tags and AI tools", () => {
    assert.ok(errors({ title: "t", tags: ["ChatGPT"], aiTools: ["chatgpt"] }).aiTools);
    ok({ title: "t", tags: ["study"], aiTools: ["ChatGPT"] });
  });
});
