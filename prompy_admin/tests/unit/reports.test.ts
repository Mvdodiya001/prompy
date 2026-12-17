import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  availableReportActions,
  bulkDismissSchema,
  REPORT_ERRORS,
  reportErrorKey,
  RESOLUTION_NOTE_MAX,
  resolveReportSchema,
  unicodeLength,
} from "@/lib/reports/actions";
import {
  groupReportsByPrompt,
  parseReportFilters,
  reportQueueQuery,
  type ReportQueueEntry,
} from "@/lib/reports/filters";

const UUID = "01950000-0000-7000-8000-000000000001";

const makeEntry = (overrides: Partial<ReportQueueEntry> = {}): ReportQueueEntry => ({
  reportId: UUID,
  promptId: "01950000-0000-7000-8000-000000000010",
  revisionId: "01950000-0000-7000-8000-000000000020",
  revisionVersion: 1,
  slug: "demo-prompt",
  promptTitle: "Demo prompt",
  promptStatus: "published",
  promptVisibility: "public",
  staffTakedown: false,
  publishedRevisionId: "01950000-0000-7000-8000-000000000020",
  ownerId: "owner-1",
  ownerHandle: "creator1",
  ownerBanned: false,
  reporterId: "reporter-1",
  reporterHandle: "rep1",
  reason: "spam",
  details: "Clear promotional spam link inside the prompt.",
  status: "open",
  handledBy: null,
  handlerHandle: null,
  handledAt: null,
  resolutionNote: null,
  createdAt: new Date("2026-12-17T08:00:00Z"),
  promptReportCount: 1,
  promptOpenReportCount: 1,
  ...overrides,
});

describe("report queue filters", () => {
  it("defaults to open and all reasons, and rejects unknown values", () => {
    assert.deepEqual(parseReportFilters({}), { status: "open", reason: "all" });
    assert.deepEqual(parseReportFilters({ status: "bogus", reason: "madeup" }), { status: "open", reason: "all" });
    assert.deepEqual(parseReportFilters({ status: "actioned", reason: "copied" }), { status: "actioned", reason: "copied" });
    assert.deepEqual(parseReportFilters({ status: ["dismissed", "open"], reason: ["unsafe"] }), {
      status: "dismissed",
      reason: "unsafe",
    });
  });

  it("serializes only non-default filters", () => {
    assert.equal(reportQueueQuery({ status: "open", reason: "all" }), "");
    assert.equal(reportQueueQuery({ status: "actioned", reason: "all" }), "?status=actioned");
    assert.equal(reportQueueQuery({ status: "dismissed", reason: "spam" }), "?status=dismissed&reason=spam");
  });

  it("groups reports by prompt and orders groups oldest-first", () => {
    const promptA = "01950000-0000-7000-8000-0000000000a0";
    const promptB = "01950000-0000-7000-8000-0000000000b0";
    const groups = groupReportsByPrompt([
      makeEntry({ reportId: "01950000-0000-7000-8000-000000000003", promptId: promptB, reason: "spam", createdAt: new Date("2026-12-17T10:00:00Z") }),
      makeEntry({ reportId: "01950000-0000-7000-8000-000000000002", promptId: promptA, reason: "copied", createdAt: new Date("2026-12-17T09:00:00Z") }),
      makeEntry({ reportId: "01950000-0000-7000-8000-000000000001", promptId: promptB, reason: "misleading", createdAt: new Date("2026-12-17T07:00:00Z") }),
    ]);

    assert.equal(groups.length, 2);
    assert.equal(groups[0].promptId, promptB);
    assert.deepEqual(groups[0].reasons, ["misleading", "spam"]);
    assert.equal(groups[0].reports.length, 2);
    assert.equal(groups[1].promptId, promptA);
    assert.equal(groups[1].reports.length, 1);
  });
});

describe("report resolution schemas and error mapping", () => {
  it("validates resolveReportSchema and counts Unicode code points", () => {
    const ok = resolveReportSchema.safeParse({
      reportId: UUID,
      status: "actioned",
      note: "  Taken down for copying.  ",
    });
    assert.equal(ok.success, true);
    if (ok.success) assert.equal(ok.data.note, "Taken down for copying.");

    // 2,000 emoji = 2,000 code points (4,000 UTF-16 units) must pass.
    const emojiMax = "😀".repeat(RESOLUTION_NOTE_MAX);
    assert.equal(unicodeLength(emojiMax), RESOLUTION_NOTE_MAX);
    assert.equal(resolveReportSchema.safeParse({ reportId: UUID, status: "dismissed", note: emojiMax }).success, true);
    assert.equal(resolveReportSchema.safeParse({ reportId: UUID, status: "dismissed", note: `${emojiMax}a` }).success, false);

    // Rejects open status, blank note, and extra keys.
    assert.equal(resolveReportSchema.safeParse({ reportId: UUID, status: "open", note: "ok" }).success, false);
    assert.equal(resolveReportSchema.safeParse({ reportId: UUID, status: "dismissed", note: "   " }).success, false);
    assert.equal(resolveReportSchema.safeParse({ reportId: UUID, status: "dismissed", note: "ok", extra: 1 }).success, false);
  });

  it("requires confirmation for bulkDismissSchema", () => {
    assert.equal(
      bulkDismissSchema.safeParse({ reportId: UUID, reporterId: "user-1", note: "Spam wave", confirm: "yes" }).success,
      true,
    );
    assert.equal(
      bulkDismissSchema.safeParse({ reportId: UUID, reporterId: "user-1", note: "Spam wave", confirm: "no" }).success,
      false,
    );
  });

  it("maps every SQL report error code to a fixed message", () => {
    for (const [sqlCode, key] of [
      ["prompy_report_stale", "report_stale"],
      ["prompy_report_not_found", "report_not_found"],
      ["prompy_report_own_prompt", "report_own_prompt"],
      ["prompy_report_note_invalid", "report_note_invalid"],
      ["prompy_report_status_invalid", "report_status_invalid"],
      ["prompy_report_none_open", "report_none_open"],
    ] as const) {
      assert.equal(reportErrorKey(new Error(`ERROR: ${sqlCode}`)), key);
      assert.ok(REPORT_ERRORS[key].length > 5);
    }
    assert.equal(reportErrorKey(new Error("something else")), null);
  });

  it("hides actions on own prompts and limits bulk-dismiss to admins", () => {
    assert.deepEqual(
      availableReportActions({ userId: "rev-1", role: "reviewer" }, { status: "open", ownerId: "owner-1", reporterId: "rep-1" }),
      { resolve: true, bulkDismiss: false },
    );
    assert.deepEqual(
      availableReportActions({ userId: "adm-1", role: "admin" }, { status: "open", ownerId: "owner-1", reporterId: "rep-1" }),
      { resolve: true, bulkDismiss: true },
    );
    assert.deepEqual(
      availableReportActions({ userId: "owner-1", role: "admin" }, { status: "open", ownerId: "owner-1", reporterId: "rep-1" }),
      { resolve: false, bulkDismiss: false },
    );
    assert.deepEqual(
      availableReportActions({ userId: "adm-1", role: "admin" }, { status: "actioned", ownerId: "owner-1", reporterId: "rep-1" }),
      { resolve: false, bulkDismiss: true },
    );
  });
});
