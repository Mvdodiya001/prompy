import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LIMITS } from "@/lib/drafts/limits";
import { parseDraft } from "@/lib/drafts/validation";
import { describeMissing, missingForReady } from "@/lib/library/readiness";
import type { LibraryStage, UpdateState } from "@/lib/library/types";
import { parseRevisionBody, rowActions } from "@/lib/publishing/rules";

const ID = "0193b5f2-7c1a-7d00-8000-0000000000aa";
const row = (stage: LibraryStage, update: UpdateState | null = null, archivedByStaff = false, open = true) =>
  rowActions({ stage, update, archivedByStaff, openRevisionId: open ? ID : null });

describe("rowActions", () => {
  it("offers submit on drafts and resubmit after changes are requested", () => {
    assert.equal(row("private").submit, "submit");
    assert.equal(row("ready").submit, "submit");
    assert.equal(row("ready").moveToPrivate, true);
    assert.equal(row("changes_requested").submit, "resubmit");
    assert.equal(row("changes_requested").edit, true);
  });

  it("locks a prompt in review and offers only withdraw", () => {
    const actions = row("in_review");
    assert.equal(actions.withdraw, true);
    assert.equal(actions.edit, false);
    assert.equal(actions.submit, null);
  });

  it("offers nothing after a rejection (the owner can only delete)", () => {
    const actions = row("not_approved");
    assert.ok(Object.values(actions).every((value) => value === false || value === null));
  });

  it("offers updates on a live prompt, one at a time", () => {
    assert.equal(row("published").startUpdate, true);
    assert.equal(row("published").archive, true);
    assert.equal(row("published", "editing").startUpdate, false);
    assert.equal(row("published", "editing").submit, "submit");
    assert.equal(row("published", "editing").discardUpdate, true);
    assert.equal(row("published", "submitted").withdraw, true);
    assert.equal(row("published", "submitted").discardUpdate, false);
    assert.equal(row("published", "changes_requested").submit, "resubmit");
    // A rejected update is closed: a new one can start.
    assert.equal(row("published", "rejected").startUpdate, true);
  });

  it("lets the owner restore their own archive, but not a staff takedown", () => {
    assert.equal(row("archived").restore, true);
    assert.equal(row("archived", null, true).restore, false);
    assert.equal(row("archived", null, true).startUpdate, false);
    assert.equal(row("archived").archive, false);
    // An open update after a takedown can be withdrawn or discarded, not edited or submitted.
    const frozen = row("archived", "editing", true);
    assert.equal(frozen.edit, false);
    assert.equal(frozen.submit, null);
    assert.equal(frozen.discardUpdate, true);
    assert.equal(row("archived", "submitted", true).withdraw, true);
    assert.equal(row("archived", "editing").edit, true);
  });

  it("offers no submit or edit without an open version", () => {
    assert.equal(row("private", null, false, false).submit, null);
    assert.equal(row("in_review", null, false, false).withdraw, false);
  });
});

describe("parseRevisionBody", () => {
  it("accepts only a version id", () => {
    assert.equal(parseRevisionBody({ revisionId: ID.toUpperCase() }), ID);
    for (const bad of [null, "x", [], {}, { revisionId: 1 }, { revisionId: "' OR 1=1 --" }, { revisionId: `${ID}x` }]) {
      assert.equal(parseRevisionBody(bad), null, JSON.stringify(bad));
    }
  });
});

describe("paid prompts need a public preview", () => {
  it("lists the preview as missing only for paid prompts", () => {
    const base = { summary: "s", hasBody: true, hasActiveHub: true };
    assert.deepEqual(missingForReady(base), []);
    assert.deepEqual(missingForReady({ ...base, paid: true, preview: "  " }), ["preview"]);
    assert.deepEqual(missingForReady({ ...base, paid: true, preview: "What you get" }), []);
    assert.equal(describeMissing(["preview"]), "a public preview");
  });

  it("limits the preview's length", () => {
    const long = parseDraft({ title: "t", preview: "x".repeat(LIMITS.preview + 1) });
    assert.equal(long.ok, false);
    const fine = parseDraft({ title: "t", preview: "  A short teaser.  " });
    assert.ok(fine.ok);
    assert.equal(fine.ok && fine.values.preview, "A short teaser.");
  });
});
