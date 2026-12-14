/**
 * Publishing workflow rules the browser and the server share (issue 11).
 * Pure, so they are unit tested. The server and the database still decide
 * every move; these only choose which buttons to offer.
 */
import type { LibraryItem, UpdateState } from "@/lib/library/types";

/** Per-person submission limits. */
export const SUBMIT_LIMITS = {
  /** Submissions (including resubmissions) per UTC day. */
  perDay: 20,
  /** Versions waiting for a decision at once. */
  waiting: 10,
} as const;

/** Largest body a workflow action reads: just a version id. */
export const ACTION_BODY_BYTES = 256;

/** The owner actions, each a route under /api/me/prompts/:id. */
export const WORKFLOW_ACTIONS = ["submit", "withdraw", "archive", "restore"] as const;
export type WorkflowAction = (typeof WORKFLOW_ACTIONS)[number];

export type RowActions = {
  /** Open the editor on the version being written. */
  edit: boolean;
  /** "submit" for a first submission, "resubmit" after changes were requested. */
  submit: "submit" | "resubmit" | null;
  withdraw: boolean;
  /** Open a new update of a live prompt. */
  startUpdate: boolean;
  /** Throw away an update that is not being reviewed. */
  discardUpdate: boolean;
  archive: boolean;
  restore: boolean;
  /** Ready drafts can go back to Private. */
  moveToPrivate: boolean;
};

const NONE: RowActions = {
  edit: false,
  submit: null,
  withdraw: false,
  startUpdate: false,
  discardUpdate: false,
  archive: false,
  restore: false,
  moveToPrivate: false,
};

type ActionInput = Pick<LibraryItem, "stage" | "update" | "archivedByStaff" | "openRevisionId">;

const openUpdate = (update: UpdateState | null) =>
  update === "editing" || update === "submitted" || update === "changes_requested";

/** Which buttons a library row offers, by stage and update state. */
export function rowActions(item: ActionInput): RowActions {
  const hasOpen = item.openRevisionId !== null;
  switch (item.stage) {
    case "private":
      return { ...NONE, edit: hasOpen, submit: hasOpen ? "submit" : null };
    case "ready":
      return { ...NONE, edit: hasOpen, submit: hasOpen ? "submit" : null, moveToPrivate: true };
    case "in_review":
      return { ...NONE, withdraw: hasOpen };
    case "changes_requested":
      return { ...NONE, edit: hasOpen, submit: hasOpen ? "resubmit" : null };
    case "not_approved":
      return NONE;
    case "published":
    case "archived": {
      const live = item.stage === "published";
      const update = openUpdate(item.update) ? item.update : null;
      // After a staff takedown an open update can only be withdrawn or discarded.
      const writable = (update === "editing" || update === "changes_requested") && !item.archivedByStaff;
      return {
        ...NONE,
        edit: writable,
        submit: !writable ? null : update === "editing" ? "submit" : "resubmit",
        withdraw: update === "submitted",
        // A takedown also stops updates: staff decide what comes back.
        startUpdate: update === null && !item.archivedByStaff,
        discardUpdate: update === "editing" || update === "changes_requested",
        archive: live,
        restore: !live && !item.archivedByStaff,
      };
    }
  }
}

/** What an owner sees about a version under review or sent back. */
export const UPDATE_LABEL: Record<UpdateState, string> = {
  editing: "Update in progress",
  submitted: "Update in review",
  changes_requested: "Update needs changes",
  rejected: "Update not approved",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads `{ "revisionId": "<uuid>" }`; anything else is null. */
export function parseRevisionBody(input: unknown): string | null {
  if (!input || typeof input !== "object") return null;
  const value = (input as Record<string, unknown>).revisionId;
  return typeof value === "string" && UUID.test(value) ? value.toLowerCase() : null;
}
