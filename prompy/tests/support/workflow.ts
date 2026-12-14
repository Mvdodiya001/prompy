// Helpers for database tests that need a published prompt or a prompt in a
// given status. Publishing goes through the same moves review uses (submit,
// then approve as staff), so the publishing workflow triggers stay on.
import type { db as Db } from "@/lib/db";

type Client = typeof Db;

/**
 * Publishes a prompt's editing version: submits it, then approves it as staff
 * (the transaction-local setting the review functions use).
 */
export async function publishForTest(db: Client, promptId: string, revisionId: string, at = new Date()) {
  await db.$transaction([
    db.$executeRaw`UPDATE "prompt_revision" SET "state" = 'submitted', "submitted_at" = ${at} WHERE "id" = ${revisionId}::uuid`,
    db.$executeRaw`UPDATE "prompt" SET "status" = 'submitted', "visibility" = 'public' WHERE "id" = ${promptId}::uuid`,
    db.$executeRaw`SELECT set_config('prompy.actor', 'staff', true)`,
    db.$executeRaw`UPDATE "prompt_revision" SET "state" = 'approved', "approved_at" = ${at} WHERE "id" = ${revisionId}::uuid`,
    db.$executeRaw`UPDATE "prompt" SET "status" = 'published', "published_revision_id" = ${revisionId}::uuid, "published_at" = ${at} WHERE "id" = ${promptId}::uuid`,
  ]);
}

/**
 * Puts a prompt straight into a status, skipping the workflow, for tests about
 * how lists show each status (not about the workflow). Only the status guard
 * is switched off, and only for this one statement.
 */
export async function forceStatusForTest(db: Client, promptId: string, status: string, visibility: string) {
  await db.$transaction([
    db.$executeRaw`ALTER TABLE "prompt" DISABLE TRIGGER "prompt_status_guard"`,
    db.$executeRaw`UPDATE "prompt" SET "status" = ${status}::publication_status, "visibility" = ${visibility}::visibility WHERE "id" = ${promptId}::uuid`,
    db.$executeRaw`ALTER TABLE "prompt" ENABLE TRIGGER "prompt_status_guard"`,
  ]);
}
