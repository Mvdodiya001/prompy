// Needs a migrated, seeded database. Creates two throwaway users and removes
// everything it made when it finishes.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, describe, it } from "node:test";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
config({ quiet: true });
process.env.SHOW_SAMPLE_CONTENT = "true";

const { db } = await import("@/lib/db");
const { createDraft, getOwnDraft, listOwnDrafts, updateDraft } = await import("@/lib/server/drafts");
const { listPublicPrompts } = await import("@/lib/server/discovery");
const { parseDraft } = await import("@/lib/drafts/validation");
const { parseBrowseParams } = await import("@/lib/discovery/query");

const run = randomBytes(4).toString("hex");
const owner = `zz-test-owner-${run}`;
const other = `zz-test-other-${run}`;
const tagPrefix = `zz-test-${run}`;

const draft = (input: Record<string, unknown>) => {
  const result = parseDraft({ title: `Test prompt ${run}`, ...input });
  assert.ok(result.ok, JSON.stringify(!result.ok && result.errors));
  return result.values;
};
const status = (promise: Promise<unknown>) =>
  promise.then(() => 0, (error: { status?: number }) => error.status ?? -1);

before(async () => {
  for (const id of [owner, other]) {
    await db.$executeRaw`INSERT INTO "user" (id, name, email, email_verified) VALUES (${id}, ${id}, ${id + "@example.invalid"}, true)`;
  }
});

after(async () => {
  await db.prompt.deleteMany({ where: { ownerId: { in: [owner, other] } } });
  await db.tag.deleteMany({ where: { slug: { startsWith: tagPrefix } } });
  await db.$executeRaw`DELETE FROM "user" WHERE id IN (${owner}, ${other})`;
  await db.$disconnect();
});

describe("drafts against the database", () => {
  let id = "";

  it("creates a private draft and reads every field back", async () => {
    const created = await createDraft(owner, draft({
      summary: "A short description",
      hub: "students",
      language: "hi",
      body: "Summarise {topic} for {audience}.",
      tags: [`${tagPrefix}-alpha`, `${tagPrefix} beta`],
      aiTools: [`${tagPrefix}-tool`],
      usageInstructions: "Replace the braces.",
      attribution: "Original idea",
      exampleInput: "Synthetic notes",
      exampleOutput: "A summary",
      exampleModel: "Some model",
      access: "paid",
      price: "499",
    }));
    id = created.id;
    assert.match(created.slug, /^test-prompt-[a-z0-9-]+-[0-9a-f]{6}$/);
    assert.equal(created.fields.hub, "students");
    assert.equal(created.fields.language, "hi");
    assert.equal(created.fields.body, "Summarise {topic} for {audience}.");
    assert.equal(created.fields.access, "paid");
    assert.equal(created.fields.price, "499");
    assert.deepEqual(created.fields.tags, [`${tagPrefix} beta`, `${tagPrefix}-alpha`].sort((a, b) => a.localeCompare(b)));
    assert.deepEqual(created.fields.aiTools, [`${tagPrefix}-tool`]);
    assert.equal(created.fields.exampleOutput, "A summary");

    const row = await db.prompt.findUniqueOrThrow({ where: { id } });
    assert.equal(row.visibility, "private");
    assert.equal(row.status, "draft");
    assert.equal(row.priceMinor, 49900);
    assert.equal(row.currency, "INR");
    const revision = await db.promptRevision.findFirstOrThrow({ where: { promptId: id } });
    assert.equal(revision.state, "editing");
    assert.deepEqual(revision.placeholders, [
      { key: "topic", label: "topic" },
      { key: "audience", label: "audience" },
    ]);
    assert.ok(revision.contentHash);
  });

  it("updates in place: switching to free clears the price, and an empty body is removed", async () => {
    const updated = await updateDraft(owner, id, draft({ body: "", access: "free", exampleOutput: "", tags: [] }));
    assert.equal(updated.fields.access, "free");
    assert.equal(updated.fields.price, "");
    assert.equal(updated.fields.body, "");
    assert.equal(updated.fields.exampleOutput, "");
    assert.deepEqual(updated.fields.tags, []);
    const row = await db.prompt.findUniqueOrThrow({ where: { id } });
    assert.equal(row.priceMinor, null);
    assert.equal(row.currency, null);
    assert.equal(await db.promptRevision.count({ where: { promptId: id } }), 1);
    assert.equal(await db.promptRevisionBody.count({ where: { revision: { promptId: id } } }), 0);
  });

  it("hides the draft from everyone else, including reads and writes", async () => {
    assert.equal(await status(getOwnDraft(other, id)), 404);
    assert.equal(await status(updateDraft(other, id, draft({ title: "Hijacked" }))), 404);
    assert.equal(await status(getOwnDraft(owner, "not-a-uuid")), 404);
    assert.equal((await getOwnDraft(owner, id)).fields.title, `Test prompt ${run}`);
    assert.deepEqual(await listOwnDrafts(other), []);
    const mine = await listOwnDrafts(owner);
    assert.deepEqual(mine.map((item) => item.id), [id]);
    assert.ok(!("body" in mine[0]!));
  });

  it("never shows a draft in public listings", async () => {
    await updateDraft(owner, id, draft({ body: "SECRET-BODY-" + run, access: "paid", price: "10" }));
    const page = await listPublicPrompts(parseBrowseParams(new URLSearchParams(`q=${run}`)));
    assert.equal(page.total, 0);
    assert.ok(!JSON.stringify(page).includes("SECRET-BODY"));
  });

  it("rejects an unknown hub and a frozen revision", async () => {
    assert.equal(await status(updateDraft(owner, id, draft({ hub: "no-such-hub" }))), 400);
    await db.$executeRaw`UPDATE prompt_revision SET state = 'submitted', submitted_at = now() WHERE prompt_id = ${id}::uuid`;
    assert.equal(await status(updateDraft(owner, id, draft({ title: "Edited after submit" }))), 409);
  });
});
