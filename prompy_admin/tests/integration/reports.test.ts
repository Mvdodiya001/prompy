/**
 * Reports moderation queue, report detail, resolution, and admin-only bulk-dismiss,
 * through the same server code the admin pages call, against a TEST database.
 * Run: DATABASE_URL=<admin test url> FIXTURE_DATABASE_URL=<owner test url> npm run test:db
 */
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import pg from "pg";

process.env.ADMIN_AUTH_SECRET = "test-secret-".padEnd(48, "x");
process.env.ADMIN_URL = "http://localhost:3100";
process.env.ADMIN_DB_ENVIRONMENT = "test";

const url = process.env.DATABASE_URL;
if (!url || /ep-curly-mode/.test(url) || /ep-curly-mode/.test(process.env.FIXTURE_DATABASE_URL ?? "")) {
  throw new Error("Set DATABASE_URL to a Neon TEST branch.");
}

const { db } = await import("@/lib/db");
const reports = await import("@/lib/server/reports");
const { ActionError } = await import("@/lib/server/action-core");
const { parseReportFilters } = await import("@/lib/reports/filters");

const pool = new pg.Pool({ connectionString: process.env.FIXTURE_DATABASE_URL ?? url, max: 3 });
const tag = `rp${Date.now().toString(36)}`;
const U = {
  owner: `${tag}-owner`,
  reviewer: `${tag}-rev`,
  admin: `${tag}-adm`,
  reporter1: `${tag}-rep1`,
  reporter2: `${tag}-rep2`,
  spammer: `${tag}-spam`,
};
const roleOf: Record<string, string> = { [U.reviewer]: "reviewer", [U.admin]: "admin" };
const handle = (id: string) => `h${tag}${id.slice(-4)}`.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(0, 20);

let promptPublic = "";
let promptSecond = "";
let promptReviewerOwned = "";
let reportOpenAction = "";
let reportOpenDismiss = "";
let reportReviewerOwn = "";
let spamReport1 = "";
let spamReport2 = "";
let spamReportOnAdminPrompt = "";
let promptAdminOwned = "";

async function makePublishedPrompt(slugSuffix: string, ownerId: string, contentHash: string) {
  const promptId = (
    await pool.query(
      `INSERT INTO "prompt" ("id", "slug", "owner_id", "updated_at")
       VALUES (uuidv7(), $1, $2, now()) RETURNING "id"`,
      [`${tag}-${slugSuffix}`, ownerId],
    )
  ).rows[0].id as string;
  const revisionId = (
    await pool.query(
      `INSERT INTO "prompt_revision" ("id", "prompt_id", "version", "title", "summary", "content_hash", "updated_at")
       VALUES (uuidv7(), $1, 1, $2, 'summary', $3, now()) RETURNING "id"`,
      [promptId, `Prompt ${slugSuffix}`, contentHash],
    )
  ).rows[0].id as string;
  await pool.query(`INSERT INTO "prompt_revision_body" ("revision_id", "body") VALUES ($1, $2)`, [
    revisionId,
    `Secret prompt body for ${slugSuffix}`,
  ]);
  await pool.query(`UPDATE "prompt" SET "status" = 'submitted', "visibility" = 'public' WHERE "id" = $1`, [promptId]);
  await pool.query(`UPDATE "prompt_revision" SET "state" = 'submitted', "submitted_at" = now() WHERE "id" = $1`, [
    revisionId,
  ]);
  const approver = ownerId === U.admin ? U.reviewer : U.admin;
  await pool.query(`SELECT "prompy_review_approve"($1, $2, NULL)`, [revisionId, approver]);
  return { promptId, revisionId };
}

async function fileFixtureReport(promptId: string, revisionId: string, reporterId: string, reason: string, details: string) {
  return (
    await pool.query(
      `INSERT INTO "report" ("id", "prompt_id", "revision_id", "reporter_id", "reason", "details", "updated_at")
       VALUES (uuidv7(), $1, $2, $3, $4::"report_reason", $5, now()) RETURNING "id"`,
      [promptId, revisionId, reporterId, reason, details],
    )
  ).rows[0].id as string;
}

const expectActionError = async (promise: Promise<unknown>, expectedCode: string) => {
  await assert.rejects(
    promise,
    (error: unknown) => error instanceof ActionError && error.code === expectedCode,
    `Expected ActionError(${expectedCode})`,
  );
};

before(async () => {
  for (const id of Object.values(U)) {
    await pool.query(
      `INSERT INTO "user" ("id", "name", "email", "email_verified", "role", "banned", "created_at", "updated_at")
       VALUES ($1, $1, $2, true, $3, false, now(), now())`,
      [id, `${id}@reports-test.invalid`, roleOf[id] ?? "user"],
    );
    await pool.query(
      `INSERT INTO "profile" ("user_id", "handle", "display_name", "updated_at") VALUES ($1, $2, $1, now())`,
      [id, handle(id)],
    );
  }

  const sharedHash = `${tag}-duplicate-hash`;
  const p1 = await makePublishedPrompt("one", U.owner, sharedHash);
  const p2 = await makePublishedPrompt("two", U.owner, sharedHash);
  const pRev = await makePublishedPrompt("rev-own", U.reviewer, `${tag}-rev-hash`);
  const pAdm = await makePublishedPrompt("adm-own", U.admin, `${tag}-adm-hash`);
  promptPublic = p1.promptId;
  promptSecond = p2.promptId;
  promptReviewerOwned = pRev.promptId;
  promptAdminOwned = pAdm.promptId;

  reportOpenAction = await fileFixtureReport(
    p1.promptId,
    p1.revisionId,
    U.reporter1,
    "copied",
    "Copied word-for-word from another listing.",
  );
  reportOpenDismiss = await fileFixtureReport(
    p1.promptId,
    p1.revisionId,
    U.reporter2,
    "misleading",
    "Claims to support tool X but does not.",
  );
  reportReviewerOwn = await fileFixtureReport(
    pRev.promptId,
    pRev.revisionId,
    U.reporter1,
    "broken",
    "This prompt owned by the reviewer is broken.",
  );
  spamReport1 = await fileFixtureReport(
    p1.promptId,
    p1.revisionId,
    U.spammer,
    "spam",
    "Automated spam report number one.",
  );
  spamReport2 = await fileFixtureReport(
    p2.promptId,
    p2.revisionId,
    U.spammer,
    "spam",
    "Automated spam report number two.",
  );
  spamReportOnAdminPrompt = await fileFixtureReport(
    pAdm.promptId,
    pAdm.revisionId,
    U.spammer,
    "spam",
    "Spam report targeting the admin's own prompt.",
  );
});

after(async () => {
  const promptsOwned = [promptPublic, promptSecond, promptReviewerOwned, promptAdminOwned].filter(Boolean);
  await pool.query(`DELETE FROM "prompt" WHERE "id" = ANY($1)`, [promptsOwned]).catch(() => {});
  await pool.query(`DELETE FROM "audit_log" WHERE "actor_id" LIKE $1`, [`${tag}%`]).catch(() => {});
  await pool.query(`DELETE FROM "user" WHERE "id" LIKE $1`, [`${tag}%`]).catch(() => {});
  await pool.end();
  await db.$disconnect();
});

describe("reports moderation queue and detail", () => {
  it("groups open reports by prompt, filters by reason, and hides own-prompt reports", async () => {
    const revOpen = await reports.listReportQueue(parseReportFilters({ status: "open" }), U.reviewer);
    const revPromptIds = revOpen.groups.map((g) => g.promptId);
    assert.ok(revPromptIds.includes(promptPublic));
    assert.ok(!revPromptIds.includes(promptReviewerOwned), "reviewer must not see reports on their own prompt");

    const copiedOnly = await reports.listReportQueue(
      parseReportFilters({ status: "open", reason: "copied" }),
      U.reviewer,
    );
    const copiedIds = copiedOnly.groups.flatMap((g) => g.reports.map((r) => r.reportId));
    assert.ok(copiedIds.includes(reportOpenAction));
    assert.ok(!copiedIds.includes(reportOpenDismiss));
  });

  it("loads report detail with sibling reports, creator summary, and content_hash duplicates, while hiding own prompts", async () => {
    const hidden = await reports.getReportDetail(reportReviewerOwn, U.reviewer);
    assert.equal(hidden, null);

    const detail = await reports.getReportDetail(reportOpenAction, U.reviewer);
    assert.ok(detail);
    assert.equal(detail.report.reason, "copied");
    assert.equal(detail.report.reporterHandle, handle(U.reporter1));
    assert.ok(detail.otherReports.some((r) => r.reportId === reportOpenDismiss));
    assert.ok(detail.creator && detail.creator.handle === handle(U.owner));
    assert.ok(detail.duplicates.some((d) => d.slug === `${tag}-two`));
  });
});

describe("report resolution and bulk-dismiss", () => {
  it("transitions open -> actioned and open -> dismissed, keeps each status in one list, and refuses stale/self/invalid", async () => {
    // Refuses own prompt in SQL even if called directly.
    await expectActionError(
      reports.resolveReport({
        reportId: reportReviewerOwn,
        actorId: U.reviewer,
        status: "dismissed",
        note: "Trying to dismiss my own prompt's report",
      }),
      "report_own_prompt",
    );

    // Refuses blank resolution note.
    await expectActionError(
      reports.resolveReport({
        reportId: reportOpenAction,
        actorId: U.reviewer,
        status: "actioned",
        note: "   ",
      }),
      "report_note_invalid",
    );

    // Action one report, dismiss the other.
    await reports.resolveReport({
      reportId: reportOpenAction,
      actorId: U.reviewer,
      status: "actioned",
      note: "Verified duplicate copy and escalated.",
    });
    await reports.resolveReport({
      reportId: reportOpenDismiss,
      actorId: U.reviewer,
      status: "dismissed",
      note: "Checked output; claim is not accurate.",
    });

    // Stale resolution is refused once handled.
    await expectActionError(
      reports.resolveReport({
        reportId: reportOpenAction,
        actorId: U.admin,
        status: "dismissed",
        note: "Late second resolution",
      }),
      "report_stale",
    );

    // Every status appears in exactly one list.
    const [openList, actionedList, dismissedList] = await Promise.all([
      reports.listReportQueue(parseReportFilters({ status: "open" }), U.reviewer),
      reports.listReportQueue(parseReportFilters({ status: "actioned" }), U.reviewer),
      reports.listReportQueue(parseReportFilters({ status: "dismissed" }), U.reviewer),
    ]);
    const idsIn = (list: typeof openList) => new Set(list.groups.flatMap((g) => g.reports.map((r) => r.reportId)));
    const openIds = idsIn(openList);
    const actionedIds = idsIn(actionedList);
    const dismissedIds = idsIn(dismissedList);

    assert.equal(openIds.has(reportOpenAction), false);
    assert.equal(actionedIds.has(reportOpenAction), true);
    assert.equal(dismissedIds.has(reportOpenAction), false);

    assert.equal(openIds.has(reportOpenDismiss), false);
    assert.equal(actionedIds.has(reportOpenDismiss), false);
    assert.equal(dismissedIds.has(reportOpenDismiss), true);

    // Audit entries were written.
    const audits = (
      await pool.query(
        `SELECT "action", "target_id" FROM "audit_log"
          WHERE "actor_id" = $1 AND "action" = 'report.resolve'`,
        [U.reviewer],
      )
    ).rows;
    assert.equal(audits.length, 2);
  });

  it("allows admins to bulk-dismiss spam reports (skipping own prompts, audited) and refuses reviewers", async () => {
    // Reviewer is refused by SQL prompy_admin_check_admin.
    await assert.rejects(
      reports.bulkDismissReports({
        reporterId: U.spammer,
        actorId: U.reviewer,
        note: "Spam wave",
      }),
      /prompy_admin_not_admin|permission|privilege/i,
    );

    // Admin bulk-dismisses the 2 reports on other people's prompts, skipping their own prompt.
    const dismissedCount = await reports.bulkDismissReports({
      reporterId: U.spammer,
      actorId: U.admin,
      note: "Confirmed spam wave from this account.",
    });
    assert.equal(dismissedCount, 2);

    const statuses = (
      await pool.query(`SELECT "id", "status"::text AS "status" FROM "report" WHERE "id" = ANY($1)`, [
        [spamReport1, spamReport2, spamReportOnAdminPrompt],
      ])
    ).rows;
    const byId = new Map(statuses.map((r) => [r.id as string, r.status as string]));
    assert.equal(byId.get(spamReport1), "dismissed");
    assert.equal(byId.get(spamReport2), "dismissed");
    assert.equal(byId.get(spamReportOnAdminPrompt), "open", "must not dismiss a report on the acting admin's own prompt");

    // Calling again when none remain is refused.
    await expectActionError(
      reports.bulkDismissReports({
        reporterId: U.spammer,
        actorId: U.admin,
        note: "Nothing left",
      }),
      "report_none_open",
    );

    const bulkAudits = (
      await pool.query(
        `SELECT "target_id", "data" FROM "audit_log"
          WHERE "actor_id" = $1 AND "action" = 'report.bulk_dismiss'`,
        [U.admin],
      )
    ).rows;
    assert.equal(bulkAudits.length, 1);
    assert.equal(bulkAudits[0].target_id, U.spammer);
    assert.equal((bulkAudits[0].data as { count: number }).count, 2);
  });
});
