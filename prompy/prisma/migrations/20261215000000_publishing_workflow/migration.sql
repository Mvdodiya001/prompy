-- Publishing workflow (issue #11).
--
-- Owners submit, withdraw, resubmit, archive and restore from this site.
-- Staff approve, request changes, reject, take down and restore only from the
-- separate admin website, through the SECURITY DEFINER functions below. Their
-- role gets EXECUTE on those functions and no UPDATE on prompts or revisions
-- (docs/review-admin.md).
--
-- Every status and revision-state move is checked here, whichever site sends
-- it. Staff-only moves also need the transaction-local setting
-- prompy.actor = 'staff', which only the review functions (and the seed
-- script and database tests, which publish through the same moves) set.

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------

ALTER TABLE "prompt"
    ADD COLUMN "archived_by_staff" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "archive_reason" TEXT;

ALTER TABLE "prompt"
    -- Only an archived prompt can carry a takedown flag or reason.
    ADD CONSTRAINT "prompt_staff_archive_only_archived" CHECK (NOT "archived_by_staff" OR "status" = 'archived'),
    ADD CONSTRAINT "prompt_archive_reason_valid" CHECK (
        "archive_reason" IS NULL
        OR ("archived_by_staff" AND char_length(btrim("archive_reason")) BETWEEN 1 AND 500)
    );

ALTER TABLE "prompt_revision"
    ADD COLUMN "proposed_access" "access",
    ADD COLUMN "proposed_price_minor" INTEGER,
    ADD COLUMN "proposed_currency" CHAR(3);

ALTER TABLE "prompt_revision"
    -- The public teaser of a paid prompt is short; the editor allows 1,000 characters.
    ADD CONSTRAINT "prompt_revision_locked_preview_length" CHECK (char_length("locked_preview") <= 1000),
    -- Same rule as prompt_price_matches_access, or nothing proposed at all.
    ADD CONSTRAINT "prompt_revision_proposed_price_valid" CHECK (
        ("proposed_access" IS NULL AND "proposed_price_minor" IS NULL AND "proposed_currency" IS NULL)
        OR ("proposed_access" = 'free' AND "proposed_price_minor" IS NULL AND "proposed_currency" IS NULL)
        OR ("proposed_access" = 'paid' AND "proposed_price_minor" > 0 AND "proposed_currency" ~ '^[A-Z]{3}$')
    );

-- A prompt has at most one version being written or reviewed at a time, so two
-- parallel "start an update" requests cannot open two.
CREATE UNIQUE INDEX "prompt_revision_one_open_idx" ON "prompt_revision" ("prompt_id")
    WHERE ("state" = ANY (ARRAY['editing'::revision_state, 'submitted'::revision_state, 'changes_requested'::revision_state]));

-- Decisions: request_changes and reject always explain themselves to the creator.
ALTER TABLE "review_decision"
    ADD CONSTRAINT "review_decision_note_required" CHECK (
        "decision" = 'approve'
        OR ("note_to_author" IS NOT NULL AND char_length(btrim("note_to_author")) >= 1)
    ),
    ADD CONSTRAINT "review_decision_note_length" CHECK (
        ("note_to_author" IS NULL OR char_length("note_to_author") <= 2000)
        AND ("internal_note" IS NULL OR char_length("internal_note") <= 2000)
    );

-- ---------------------------------------------------------------------------
-- Allowed moves
-- ---------------------------------------------------------------------------

CREATE FUNCTION "prompy_is_staff_actor"() RETURNS boolean
LANGUAGE sql STABLE AS $$
    SELECT coalesce(current_setting('prompy.actor', true), '') = 'staff'
$$;

-- prompt.status. Owner moves: draft -> submitted, submitted -> draft
-- (withdraw), changes_requested -> submitted, published -> archived and back
-- (unless staff archived it). Staff moves: submitted -> published /
-- changes_requested / rejected, and taking down or restoring any listing.
CREATE FUNCTION "prompy_prompt_status_guard"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    staff boolean := "prompy_is_staff_actor"();
    owner_move boolean;
    staff_move boolean;
    v_move text;
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW."status" <> 'draft' OR NEW."published_revision_id" IS NOT NULL OR NEW."archived_by_staff" THEN
            RAISE EXCEPTION 'prompy_status_not_allowed: a new prompt starts as a draft' USING ERRCODE = 'check_violation';
        END IF;
        RETURN NEW;
    END IF;

    IF NEW."archived_by_staff" IS DISTINCT FROM OLD."archived_by_staff"
       OR NEW."archive_reason" IS DISTINCT FROM OLD."archive_reason" THEN
        IF NOT staff THEN
            RAISE EXCEPTION 'prompy_status_not_allowed: only staff can take down or restore a listing' USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    IF NEW."status" = OLD."status" THEN
        RETURN NEW;
    END IF;

    v_move := OLD."status"::text || '>' || NEW."status"::text;
    owner_move := v_move IN ('draft>submitted', 'submitted>draft', 'changes_requested>submitted',
                             'published>archived', 'archived>published');
    staff_move := v_move IN ('submitted>published', 'submitted>changes_requested', 'submitted>rejected',
                             'published>archived', 'archived>published');

    IF staff_move AND staff THEN
        RETURN NEW;
    END IF;
    IF owner_move AND NOT (OLD."status" = 'archived' AND OLD."archived_by_staff") THEN
        RETURN NEW;
    END IF;
    RAISE EXCEPTION 'prompy_status_not_allowed: % to %', OLD."status", NEW."status" USING ERRCODE = 'check_violation';
END $$;

CREATE TRIGGER "prompt_status_guard"
    BEFORE INSERT OR UPDATE OF "status", "archived_by_staff", "archive_reason" ON "prompt"
    FOR EACH ROW EXECUTE FUNCTION "prompy_prompt_status_guard"();

-- prompt_revision.state. Owner moves: editing -> submitted, submitted ->
-- editing (withdraw), changes_requested -> submitted. Staff moves: submitted ->
-- approved / changes_requested / rejected, approved -> superseded (an update
-- replaced it). Rejected and superseded versions never move again.
CREATE FUNCTION "prompy_revision_state_guard"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    staff boolean := "prompy_is_staff_actor"();
    v_move text;
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW."state" <> 'editing' THEN
            RAISE EXCEPTION 'prompy_state_not_allowed: a new version starts as editing' USING ERRCODE = 'check_violation';
        END IF;
        RETURN NEW;
    END IF;

    IF NEW."state" = OLD."state" THEN
        RETURN NEW;
    END IF;

    v_move := OLD."state"::text || '>' || NEW."state"::text;
    IF v_move IN ('editing>submitted', 'submitted>editing', 'changes_requested>submitted') THEN
        RETURN NEW;
    END IF;
    IF staff AND v_move IN ('submitted>approved', 'submitted>changes_requested', 'submitted>rejected') THEN
        RETURN NEW;
    END IF;

    IF staff AND OLD."state" = 'approved' AND NEW."state" = 'superseded' THEN
        -- The version on show can never be superseded.
        IF EXISTS (SELECT 1 FROM "prompt" WHERE "published_revision_id" = OLD."id") THEN
            RAISE EXCEPTION 'prompy_state_not_allowed: the published version cannot be superseded' USING ERRCODE = 'check_violation';
        END IF;
        RETURN NEW;
    END IF;

    RAISE EXCEPTION 'prompy_state_not_allowed: % to %', OLD."state", NEW."state" USING ERRCODE = 'check_violation';
END $$;

CREATE TRIGGER "prompt_revision_state_guard"
    BEFORE INSERT OR UPDATE OF "state" ON "prompt_revision"
    FOR EACH ROW EXECUTE FUNCTION "prompy_revision_state_guard"();

-- A decision is recorded only together with the move it describes: the version
-- is already in the state the decision leads to, in the same transaction.
CREATE FUNCTION "prompy_review_decision_matches"() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
    s "revision_state";
BEGIN
    SELECT "state" INTO s FROM "prompt_revision" WHERE "id" = NEW."revision_id";
    IF NOT "prompy_is_staff_actor"()
       OR s IS DISTINCT FROM (CASE NEW."decision"
                                  WHEN 'approve' THEN 'approved'
                                  WHEN 'request_changes' THEN 'changes_requested'
                                  ELSE 'rejected' END)::revision_state THEN
        RAISE EXCEPTION 'prompy_review_decision_mismatch' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;

CREATE TRIGGER "review_decision_matches"
    BEFORE INSERT ON "review_decision"
    FOR EACH ROW EXECUTE FUNCTION "prompy_review_decision_matches"();

-- ---------------------------------------------------------------------------
-- Staff functions for the admin website
-- ---------------------------------------------------------------------------

-- Checks the reviewer: an existing, unbanned user with the admin role who does
-- not own the prompt. Raises a named error otherwise.
CREATE FUNCTION "prompy_review_check_reviewer"(p_reviewer TEXT, p_owner TEXT) RETURNS void
LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM "user" u
         WHERE u."id" = p_reviewer
           AND 'admin' = ANY (string_to_array(replace(coalesce(u."role", ''), ' ', ''), ','))
           AND NOT (coalesce(u."banned", false)
                    AND (u."ban_expires" IS NULL OR u."ban_expires" > CURRENT_TIMESTAMP))
    ) THEN
        RAISE EXCEPTION 'prompy_review_not_staff' USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF p_owner IS NOT DISTINCT FROM p_reviewer THEN
        RAISE EXCEPTION 'prompy_review_self' USING ERRCODE = 'insufficient_privilege';
    END IF;
END $$;

-- Locks a submitted version and its prompt (prompt first, the order owners'
-- requests use) and returns the prompt id. Raises prompy_review_stale when the
-- version is no longer waiting for a decision.
CREATE FUNCTION "prompy_review_lock"(p_revision UUID) RETURNS UUID
LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE
    v_prompt_id UUID;
    v_state revision_state;
BEGIN
    SELECT "prompt_id" INTO v_prompt_id FROM "prompt_revision" WHERE "id" = p_revision;
    IF v_prompt_id IS NULL THEN
        RAISE EXCEPTION 'prompy_review_not_found' USING ERRCODE = 'no_data_found';
    END IF;
    PERFORM 1 FROM "prompt" WHERE "id" = v_prompt_id FOR UPDATE;
    SELECT "state" INTO v_state FROM "prompt_revision" WHERE "id" = p_revision FOR UPDATE;
    IF v_state IS DISTINCT FROM 'submitted' THEN
        RAISE EXCEPTION 'prompy_review_stale' USING ERRCODE = 'serialization_failure';
    END IF;
    RETURN v_prompt_id;
END $$;

CREATE FUNCTION "prompy_review_note"(p_note TEXT, p_required boolean) RETURNS TEXT
LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
    IF p_note IS NOT NULL AND char_length(p_note) > 2000 THEN
        RAISE EXCEPTION 'prompy_review_note_too_long' USING ERRCODE = 'check_violation';
    END IF;
    IF p_required AND (p_note IS NULL OR btrim(p_note) = '') THEN
        RAISE EXCEPTION 'prompy_review_note_required' USING ERRCODE = 'check_violation';
    END IF;
    RETURN nullif(btrim(p_note), '');
END $$;

-- Approves a submitted version. A first version publishes the prompt; an
-- update becomes the published version and the old one is superseded, in one
-- transaction. A proposed price is applied. Returns the prompt's status.
CREATE FUNCTION "prompy_review_approve"(p_revision UUID, p_reviewer TEXT, p_note TEXT DEFAULT NULL)
RETURNS publication_status
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    p "prompt";
    r "prompt_revision";
    v_pid UUID;
    v_note TEXT := "prompy_review_note"(p_note, false);
    v_old UUID;
    v_status publication_status;
BEGIN
    v_pid := "prompy_review_lock"(p_revision);
    SELECT * INTO p FROM "prompt" WHERE "id" = v_pid;
    SELECT * INTO r FROM "prompt_revision" WHERE "id" = p_revision;
    PERFORM "prompy_review_check_reviewer"(p_reviewer, p."owner_id");
    PERFORM set_config('prompy.actor', 'staff', true);

    UPDATE "prompt_revision" SET "state" = 'approved', "approved_at" = CURRENT_TIMESTAMP,
           "updated_at" = CURRENT_TIMESTAMP
     WHERE "id" = r."id";

    v_old := p."published_revision_id";
    IF v_old IS NULL THEN
        -- A first version: only a prompt waiting for review can be published.
        IF p."status" <> 'submitted' THEN
            RAISE EXCEPTION 'prompy_review_stale' USING ERRCODE = 'serialization_failure';
        END IF;
        v_status := 'published';
    ELSE
        v_status := p."status";
    END IF;

    UPDATE "prompt" SET
        "status" = v_status,
        "published_revision_id" = r."id",
        "published_at" = coalesce("published_at", CURRENT_TIMESTAMP),
        "access" = coalesce(r."proposed_access", "access"),
        "price_minor" = CASE WHEN r."proposed_access" IS NULL THEN "price_minor" ELSE r."proposed_price_minor" END,
        "currency" = CASE WHEN r."proposed_access" IS NULL THEN "currency" ELSE r."proposed_currency" END,
        "updated_at" = CURRENT_TIMESTAMP
     WHERE "id" = p."id";

    IF v_old IS NOT NULL THEN
        UPDATE "prompt_revision" SET "state" = 'superseded', "updated_at" = CURRENT_TIMESTAMP
         WHERE "id" = v_old;
    END IF;

    INSERT INTO "review_decision" ("id", "revision_id", "reviewer_id", "decision", "note_to_author")
    VALUES (uuidv7(), r."id", p_reviewer, 'approve', v_note);
    INSERT INTO "audit_log" ("actor_id", "action", "target_type", "target_id", "data")
    VALUES (p_reviewer, 'review.approve', 'prompt_revision', r."id"::text,
            jsonb_build_object('promptId', p."id", 'update', v_old IS NOT NULL, 'replaced', v_old));
    RETURN v_status;
END $$;

-- Sends a submitted version back to its creator. A first version moves the
-- prompt to changes_requested; an update leaves the live version listed.
CREATE FUNCTION "prompy_review_request_changes"(
    p_revision UUID, p_reviewer TEXT, p_note_to_author TEXT, p_internal_note TEXT DEFAULT NULL)
RETURNS publication_status
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    p "prompt";
    r "prompt_revision";
    v_pid UUID;
    v_note TEXT := "prompy_review_note"(p_note_to_author, true);
    v_internal TEXT := "prompy_review_note"(p_internal_note, false);
    v_status publication_status;
BEGIN
    v_pid := "prompy_review_lock"(p_revision);
    SELECT * INTO p FROM "prompt" WHERE "id" = v_pid;
    SELECT * INTO r FROM "prompt_revision" WHERE "id" = p_revision;
    PERFORM "prompy_review_check_reviewer"(p_reviewer, p."owner_id");
    PERFORM set_config('prompy.actor', 'staff', true);

    UPDATE "prompt_revision" SET "state" = 'changes_requested', "updated_at" = CURRENT_TIMESTAMP
     WHERE "id" = r."id";
    v_status := CASE WHEN p."published_revision_id" IS NULL THEN 'changes_requested' ELSE p."status" END;
    UPDATE "prompt" SET "status" = v_status, "updated_at" = CURRENT_TIMESTAMP WHERE "id" = p."id";

    INSERT INTO "review_decision" ("id", "revision_id", "reviewer_id", "decision", "note_to_author", "internal_note")
    VALUES (uuidv7(), r."id", p_reviewer, 'request_changes', v_note, v_internal);
    INSERT INTO "audit_log" ("actor_id", "action", "target_type", "target_id", "data")
    VALUES (p_reviewer, 'review.request_changes', 'prompt_revision', r."id"::text,
            jsonb_build_object('promptId', p."id", 'update', p."published_revision_id" IS NOT NULL));
    RETURN v_status;
END $$;

-- Rejects a submitted version (final). A first version moves the prompt to
-- rejected; an update is closed and the live version stays listed.
CREATE FUNCTION "prompy_review_reject"(
    p_revision UUID, p_reviewer TEXT, p_note_to_author TEXT, p_internal_note TEXT DEFAULT NULL)
RETURNS publication_status
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    p "prompt";
    r "prompt_revision";
    v_pid UUID;
    v_note TEXT := "prompy_review_note"(p_note_to_author, true);
    v_internal TEXT := "prompy_review_note"(p_internal_note, false);
    v_status publication_status;
BEGIN
    v_pid := "prompy_review_lock"(p_revision);
    SELECT * INTO p FROM "prompt" WHERE "id" = v_pid;
    SELECT * INTO r FROM "prompt_revision" WHERE "id" = p_revision;
    PERFORM "prompy_review_check_reviewer"(p_reviewer, p."owner_id");
    PERFORM set_config('prompy.actor', 'staff', true);

    UPDATE "prompt_revision" SET "state" = 'rejected', "updated_at" = CURRENT_TIMESTAMP
     WHERE "id" = r."id";
    v_status := CASE WHEN p."published_revision_id" IS NULL THEN 'rejected' ELSE p."status" END;
    UPDATE "prompt" SET "status" = v_status, "updated_at" = CURRENT_TIMESTAMP WHERE "id" = p."id";

    INSERT INTO "review_decision" ("id", "revision_id", "reviewer_id", "decision", "note_to_author", "internal_note")
    VALUES (uuidv7(), r."id", p_reviewer, 'reject', v_note, v_internal);
    INSERT INTO "audit_log" ("actor_id", "action", "target_type", "target_id", "data")
    VALUES (p_reviewer, 'review.reject', 'prompt_revision', r."id"::text,
            jsonb_build_object('promptId', p."id", 'update', p."published_revision_id" IS NOT NULL));
    RETURN v_status;
END $$;

-- Takes down a listed prompt with a reason the owner sees. The owner cannot
-- restore it. Also marks an owner-archived prompt as taken down.
CREATE FUNCTION "prompy_moderation_archive"(p_prompt UUID, p_actor TEXT, p_reason TEXT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    p "prompt";
    v_reason TEXT := "prompy_review_note"(p_reason, true);
BEGIN
    IF char_length(v_reason) > 500 THEN
        RAISE EXCEPTION 'prompy_review_note_too_long' USING ERRCODE = 'check_violation';
    END IF;
    SELECT * INTO p FROM "prompt" WHERE "id" = p_prompt FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'prompy_review_not_found' USING ERRCODE = 'no_data_found';
    END IF;
    IF p."status" NOT IN ('published', 'archived') THEN
        RAISE EXCEPTION 'prompy_review_stale' USING ERRCODE = 'serialization_failure';
    END IF;
    PERFORM "prompy_review_check_reviewer"(p_actor, p."owner_id");
    PERFORM set_config('prompy.actor', 'staff', true);

    UPDATE "prompt" SET "status" = 'archived', "archived_by_staff" = true, "archive_reason" = v_reason,
           "archived_at" = coalesce("archived_at", CURRENT_TIMESTAMP), "updated_at" = CURRENT_TIMESTAMP
     WHERE "id" = p_prompt;
    INSERT INTO "audit_log" ("actor_id", "action", "target_type", "target_id", "data")
    VALUES (p_actor, 'moderation.archive', 'prompt', p_prompt::text,
            jsonb_build_object('reason', v_reason, 'was', p."status"));
END $$;

-- Lists a taken-down (or owner-archived) prompt again with its approved version.
CREATE FUNCTION "prompy_moderation_restore"(p_prompt UUID, p_actor TEXT)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    p "prompt";
BEGIN
    SELECT * INTO p FROM "prompt" WHERE "id" = p_prompt FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'prompy_review_not_found' USING ERRCODE = 'no_data_found';
    END IF;
    IF p."status" <> 'archived' OR p."published_revision_id" IS NULL OR p."visibility" <> 'public' THEN
        RAISE EXCEPTION 'prompy_review_stale' USING ERRCODE = 'serialization_failure';
    END IF;
    PERFORM "prompy_review_check_reviewer"(p_actor, p."owner_id");
    PERFORM set_config('prompy.actor', 'staff', true);

    UPDATE "prompt" SET "status" = 'published', "archived_by_staff" = false, "archive_reason" = NULL,
           "archived_at" = NULL, "updated_at" = CURRENT_TIMESTAMP
     WHERE "id" = p_prompt;
    INSERT INTO "audit_log" ("actor_id", "action", "target_type", "target_id", "data")
    VALUES (p_actor, 'moderation.restore', 'prompt', p_prompt::text, '{}'::jsonb);
END $$;

REVOKE EXECUTE ON FUNCTION "prompy_review_approve"(uuid, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION "prompy_review_request_changes"(uuid, text, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION "prompy_review_reject"(uuid, text, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION "prompy_moderation_archive"(uuid, text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION "prompy_moderation_restore"(uuid, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION "prompy_review_check_reviewer"(text, text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION "prompy_review_lock"(uuid) FROM PUBLIC;

-- ---------------------------------------------------------------------------
-- Views for the admin website (read-only; grant SELECT to its role)
-- ---------------------------------------------------------------------------

-- Versions waiting for a decision, oldest first. Prompt text itself is in
-- prompt_revision_body, which the admin role reads separately.
CREATE VIEW "review_queue" AS
SELECT
    r."id" AS "revision_id",
    r."prompt_id",
    p."slug",
    r."version",
    (p."published_revision_id" IS NOT NULL) AS "is_update",
    r."title",
    r."summary",
    h."name" AS "hub_name",
    coalesce((SELECT string_agg(t."name", ', ' ORDER BY t."name")
                FROM "revision_tag" rt JOIN "tag" t ON t."id" = rt."tag_id"
               WHERE rt."revision_id" = r."id"), '') AS "tags",
    p."type",
    coalesce(r."proposed_access", p."access") AS "access",
    CASE WHEN r."proposed_access" IS NULL THEN p."price_minor" ELSE r."proposed_price_minor" END AS "price_minor",
    CASE WHEN r."proposed_access" IS NULL THEN p."currency" ELSE r."proposed_currency" END AS "currency",
    p."owner_id",
    pr."handle" AS "owner_handle",
    (coalesce(u."banned", false) AND (u."ban_expires" IS NULL OR u."ban_expires" > CURRENT_TIMESTAMP)) AS "owner_banned",
    r."submitted_at",
    (SELECT count(*) FROM "review_decision" d
       JOIN "prompt_revision" r2 ON r2."id" = d."revision_id"
      WHERE r2."prompt_id" = r."prompt_id")::integer AS "earlier_decisions"
FROM "prompt_revision" r
JOIN "prompt" p ON p."id" = r."prompt_id"
LEFT JOIN "hub" h ON h."id" = r."hub_id"
LEFT JOIN "user" u ON u."id" = p."owner_id"
LEFT JOIN "profile" pr ON pr."user_id" = p."owner_id"
WHERE r."state" = 'submitted';

-- Every decision, with the reviewer and both notes.
CREATE VIEW "review_history" AS
SELECT
    d."id" AS "decision_id",
    d."created_at",
    d."decision",
    d."reviewer_id",
    d."note_to_author",
    d."internal_note",
    r."id" AS "revision_id",
    r."version",
    r."prompt_id",
    p."slug"
FROM "review_decision" d
JOIN "prompt_revision" r ON r."id" = d."revision_id"
JOIN "prompt" p ON p."id" = r."prompt_id";
