"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowUpRight, Pencil, Trash2 } from "lucide-react";
import {
  archiveOwnPrompt,
  deleteOwnPrompt,
  discardOwnUpdate,
  restoreOwnPrompt,
  setPromptVisibility,
  startOwnUpdate,
  submitOwnPrompt,
  withdrawOwnPrompt,
  type ActionResult,
} from "@/lib/library/client";
import { describeMissing } from "@/lib/library/readiness";
import type { LibraryItem } from "@/lib/library/types";
import { rowActions } from "@/lib/publishing/rules";
import { ConfirmDialog } from "./confirm-dialog";

type Confirming = "delete" | "archive" | "discard" | null;

const DIALOG: Record<Exclude<Confirming, null>, { title: string; confirm: string; text: (title: string) => string }> = {
  delete: {
    title: "Delete this prompt?",
    confirm: "Delete permanently",
    text: (title) => `“${title}” and its saved example will be removed for good. This can't be undone.`,
  },
  archive: {
    title: "Archive this prompt?",
    confirm: "Archive",
    text: (title) =>
      `“${title}” stops being listed, in search and on your profile. Its stars are kept, people who bought it can still open it, and you can restore it later.`,
  },
  discard: {
    title: "Discard this update?",
    confirm: "Discard update",
    text: (title) => `Your unpublished changes to “${title}” will be removed. The live version stays as it is.`,
  },
};

/**
 * Buttons on one library row, chosen by the row's stage and update state
 * (rowActions). They only offer what the server would allow; the server and
 * the database still decide everything and the page is re-read after any
 * change. Only one request runs at a time per row (a ref blocks a second click
 * before React re-renders).
 */
export function RowActions({ item }: { item: LibraryItem }) {
  const router = useRouter();
  const busy = useRef(false);
  const focusResults = useRef(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [confirming, setConfirming] = useState<Confirming>(null);
  // The dialog stays mounted so it can close (and hand focus back) normally;
  // it keeps showing the last kind while it closes.
  const [shown, setShown] = useState<Exclude<Confirming, null>>("delete");
  const dialog = DIALOG[shown];
  const openDialog = (kind: Exclude<Confirming, null>) => {
    setMessage("");
    setShown(kind);
    setConfirming(kind);
  };
  const actions = rowActions(item);
  const revisionId = item.openRevisionId;

  const run = async (action: () => Promise<ActionResult & { href?: string }>, onDone?: () => void) => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setMessage("");
    const result = await action();
    busy.current = false;
    setPending(false);
    if (!result.ok) {
      const detail = result.missing?.length ? ` Add ${describeMissing(result.missing)} first.` : "";
      setMessage(result.missing?.length ? `Not ready yet.${detail}` : result.message);
      return;
    }
    onDone?.();
    if (result.href) router.push(result.href);
    else router.refresh();
  };

  const confirmAction = (kind: Exclude<Confirming, null>) => {
    if (kind === "delete") return () => deleteOwnPrompt(item.id);
    if (kind === "archive") return () => archiveOwnPrompt(item.id);
    return () => discardOwnUpdate(item.id, revisionId ?? "");
  };

  const canSubmit = actions.submit !== null && item.missing.length === 0;
  const hintId = `missing-${item.id}`;
  const needsHint = actions.submit !== null && item.missing.length > 0;
  const label = (text: string) => (
    <>
      {text}
      <span className="sr-only"> {item.title}</span>
    </>
  );

  return (
    <div className="local-item-actions">
      {item.viewable && (
        <Link href={`/prompt/${item.slug}`} className="button button-outline">
          View <ArrowUpRight size={16} aria-hidden="true" />
          <span className="sr-only"> {item.title}</span>
        </Link>
      )}
      {actions.edit && (
        <Link href={`/create?edit=${encodeURIComponent(item.id)}`} className="button button-outline">
          <Pencil size={16} aria-hidden="true" /> {label(item.update ? "Edit update" : "Edit")}
        </Link>
      )}
      {actions.submit && revisionId && (
        <button
          type="button"
          className="button button-dark"
          disabled={pending || !canSubmit}
          aria-describedby={needsHint ? hintId : undefined}
          onClick={() => run(() => submitOwnPrompt(item.id, revisionId))}
        >
          {label(actions.submit === "resubmit" ? "Resubmit for review" : "Submit for review")}
        </button>
      )}
      {actions.withdraw && revisionId && (
        <button
          type="button"
          className="button button-outline"
          disabled={pending}
          onClick={() => run(() => withdrawOwnPrompt(item.id, revisionId))}
        >
          {label("Withdraw from review")}
        </button>
      )}
      {actions.startUpdate && (
        <button type="button" className="button button-outline" disabled={pending} onClick={() => run(() => startOwnUpdate(item.id))}>
          {label("Start an update")}
        </button>
      )}
      {actions.moveToPrivate && (
        <button
          type="button"
          className="button button-outline"
          disabled={pending}
          onClick={() => run(() => setPromptVisibility(item.id, "private"))}
        >
          {label("Move back to private")}
        </button>
      )}
      {actions.restore && (
        <button type="button" className="button button-outline" disabled={pending} onClick={() => run(() => restoreOwnPrompt(item.id))}>
          {label("Restore listing")}
        </button>
      )}
      {(["discard", "archive"] as const).map((kind) =>
        (kind === "discard" ? actions.discardUpdate : actions.archive) ? (
          <button
            key={kind}
            type="button"
            className="button button-outline"
            disabled={pending}
            onClick={() => openDialog(kind)}
          >
            {label(kind === "discard" ? "Discard update" : "Archive")}
          </button>
        ) : null,
      )}
      {item.deletable && (
        <button
          type="button"
          className="delete-local-button"
          aria-label={`Delete ${item.title}`}
          disabled={pending}
          onClick={() => openDialog("delete")}
        >
          <Trash2 size={18} aria-hidden="true" />
        </button>
      )}
      {item.stage === "in_review" && <p className="row-hint">Locked while it is being reviewed.</p>}
      {item.stage === "archived" && !item.archivedByStaff && <p className="row-hint">No longer listed. Only you can open it.</p>}
      {needsHint && (
        <p id={hintId} className="row-hint">
          Add {describeMissing(item.missing)} to submit this.
        </p>
      )}
      <p role="status" className="row-hint form-error">
        {confirming ? "" : message}
      </p>
      <ConfirmDialog
        open={confirming !== null}
        title={dialog.title}
        confirmLabel={dialog.confirm}
        pending={pending}
        error={confirming ? message : ""}
        onClosed={() => {
          if (!focusResults.current) return;
          focusResults.current = false;
          document.getElementById("library-results")?.focus();
        }}
        onCancel={() => {
          setConfirming(null);
          setMessage("");
        }}
        onConfirm={() =>
          run(confirmAction(shown), () => {
            // The modal still makes the page inert; focus moves once it has closed.
            focusResults.current = true;
            setConfirming(null);
          })
        }
      >
        <p>{dialog.text(item.title)}</p>
      </ConfirmDialog>
    </div>
  );
}
