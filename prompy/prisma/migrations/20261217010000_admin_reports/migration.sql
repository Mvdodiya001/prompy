-- Admin website reports moderation queue and resolution workflow (issues #17 / #53).
--
-- Read-only view (admin_report_queue) and two SECURITY DEFINER functions
-- (prompy_admin_resolve_report, prompy_admin_bulk_dismiss_reports).
-- No table changes. Prompt body text is never in the view: staff read it only
-- through prompy_admin_read_revision_body, which writes an audit_log entry.

CREATE VIEW "admin_report_queue" WITH (security_barrier = true) AS
SELECT
    rp."id" AS "report_id",
    rp."prompt_id",
    rp."revision_id",
    rv."version" AS "revision_version",
    p."slug",
    coalesce(rv."title", pub."title", p."slug") AS "prompt_title",
    p."status"::text AS "prompt_status",
    p."visibility"::text AS "prompt_visibility",
    p."archived_by_staff" AS "staff_takedown",
    p."published_revision_id",
    p."owner_id",
    op."handle"::text AS "owner_handle",
    (
        coalesce(ou."banned", false)
        AND (ou."ban_expires" IS NULL OR ou."ban_expires" > CURRENT_TIMESTAMP)
    ) AS "owner_banned",
    rp."reporter_id",
    rpr."handle"::text AS "reporter_handle",
    rp."reason"::text AS "reason",
    rp."details",
    rp."status"::text AS "status",
    rp."handled_by",
    hp."handle"::text AS "handler_handle",
    rp."handled_at",
    rp."resolution_note",
    rp."created_at",
    count(*) OVER (PARTITION BY rp."prompt_id")::integer AS "prompt_report_count",
    count(*) FILTER (WHERE rp."status" = 'open') OVER (PARTITION BY rp."prompt_id")::integer AS "prompt_open_report_count"
FROM "report" rp
JOIN "prompt" p ON p."id" = rp."prompt_id"
LEFT JOIN "prompt_revision" rv ON rv."id" = rp."revision_id"
LEFT JOIN "prompt_revision" pub ON pub."id" = p."published_revision_id"
LEFT JOIN "user" ou ON ou."id" = p."owner_id"
LEFT JOIN "profile" op ON op."user_id" = p."owner_id"
LEFT JOIN "profile" rpr ON rpr."user_id" = rp."reporter_id"
LEFT JOIN "profile" hp ON hp."user_id" = rp."handled_by";

-- Resolve a single open report (reviewer, admin or superadmin). Refuses self-prompts,
-- already-handled reports (stale), invalid target statuses, and missing/over-long notes.
CREATE FUNCTION "prompy_admin_resolve_report"(
    p_report UUID,
    p_actor TEXT,
    p_status "report_status",
    p_note TEXT
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_report "report";
    v_owner_id TEXT;
    v_note TEXT := btrim(coalesce(p_note, ''));
BEGIN
    PERFORM "prompy_admin_check_staff"(p_actor);

    IF p_status IS NULL OR p_status NOT IN ('actioned', 'dismissed') THEN
        RAISE EXCEPTION 'prompy_report_status_invalid' USING ERRCODE = 'invalid_parameter_value';
    END IF;

    IF v_note = '' OR char_length(v_note) > 2000 THEN
        RAISE EXCEPTION 'prompy_report_note_invalid' USING ERRCODE = 'check_violation';
    END IF;

    SELECT * INTO v_report FROM "report" WHERE "id" = p_report FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'prompy_report_not_found' USING ERRCODE = 'no_data_found';
    END IF;

    SELECT p."owner_id" INTO v_owner_id FROM "prompt" p WHERE p."id" = v_report."prompt_id" FOR SHARE;
    IF v_owner_id IS NOT DISTINCT FROM p_actor THEN
        RAISE EXCEPTION 'prompy_report_own_prompt' USING ERRCODE = 'insufficient_privilege';
    END IF;

    IF v_report."status" <> 'open' THEN
        RAISE EXCEPTION 'prompy_report_stale' USING ERRCODE = 'serialization_failure';
    END IF;

    UPDATE "report"
       SET "status" = p_status,
           "handled_by" = p_actor,
           "handled_at" = CURRENT_TIMESTAMP,
           "resolution_note" = v_note,
           "updated_at" = CURRENT_TIMESTAMP
     WHERE "id" = p_report;

    INSERT INTO "audit_log" ("actor_id", "action", "target_type", "target_id", "data")
    VALUES (
        p_actor,
        'report.resolve',
        'report',
        p_report::text,
        jsonb_build_object(
            'promptId', v_report."prompt_id",
            'reason', v_report."reason"::text,
            'status', p_status::text,
            'note', v_note
        )
    );
END $$;

-- Bulk-dismiss all open reports filed by one reporter (admin or superadmin only).
-- Skips any prompt owned by the acting admin so staff can never resolve reports on
-- their own prompts. Locks rows in id order and writes one audit entry.
CREATE FUNCTION "prompy_admin_bulk_dismiss_reports"(
    p_reporter TEXT,
    p_actor TEXT,
    p_note TEXT
) RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    v_note TEXT := btrim(coalesce(p_note, ''));
    v_ids UUID[];
    v_count INTEGER;
BEGIN
    PERFORM "prompy_admin_check_admin"(p_actor);

    IF btrim(coalesce(p_reporter, '')) = '' THEN
        RAISE EXCEPTION 'prompy_report_not_found' USING ERRCODE = 'no_data_found';
    END IF;

    IF v_note = '' OR char_length(v_note) > 2000 THEN
        RAISE EXCEPTION 'prompy_report_note_invalid' USING ERRCODE = 'check_violation';
    END IF;

    SELECT array_agg(locked."id" ORDER BY locked."id")
      INTO v_ids
      FROM (
          SELECT rp."id"
            FROM "report" rp
            JOIN "prompt" p ON p."id" = rp."prompt_id"
           WHERE rp."reporter_id" = p_reporter
             AND rp."status" = 'open'
             AND p."owner_id" IS DISTINCT FROM p_actor
           ORDER BY rp."id" ASC
           FOR UPDATE OF rp
      ) locked;

    IF v_ids IS NULL OR array_length(v_ids, 1) IS NULL THEN
        RAISE EXCEPTION 'prompy_report_none_open' USING ERRCODE = 'serialization_failure';
    END IF;

    UPDATE "report"
       SET "status" = 'dismissed',
           "handled_by" = p_actor,
           "handled_at" = CURRENT_TIMESTAMP,
           "resolution_note" = v_note,
           "updated_at" = CURRENT_TIMESTAMP
     WHERE "id" = ANY(v_ids);

    v_count := array_length(v_ids, 1);

    INSERT INTO "audit_log" ("actor_id", "action", "target_type", "target_id", "data")
    VALUES (
        p_actor,
        'report.bulk_dismiss',
        'user',
        p_reporter,
        jsonb_build_object('count', v_count, 'note', v_note)
    );

    RETURN v_count;
END $$;

GRANT SELECT ON "admin_report_queue" TO "prompy_admin_site";

REVOKE EXECUTE ON FUNCTION "prompy_admin_resolve_report"(uuid, text, "report_status", text) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION "prompy_admin_bulk_dismiss_reports"(text, text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION
    "prompy_admin_resolve_report"(uuid, text, "report_status", text),
    "prompy_admin_bulk_dismiss_reports"(text, text, text)
    TO "prompy_admin_site";
