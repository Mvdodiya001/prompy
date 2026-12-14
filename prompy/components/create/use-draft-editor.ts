"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveDraft } from "@/lib/drafts/client";
import type { DraftFields, DraftRecord } from "@/lib/drafts/types";
import { parseDraft, type FieldErrors } from "@/lib/drafts/validation";

export type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; at: Date | null }
  | { kind: "invalid"; message: string }
  | { kind: "error"; message: string };

const AUTOSAVE_DELAY_MS = 2000;

/**
 * Form state, validation and saving for the editor. Saves are serialised:
 * edits made while a save is running are saved right after it finishes.
 * `onSaved` is told about every successful save (to keep the drafts list current).
 */
export function useDraftEditor(
  initial: { id: string | null; fields: DraftFields; revisionId?: string | null },
  onSaved: (draft: DraftRecord) => void,
) {
  const [fields, setFields] = useState(initial.fields);
  const [draftId, setDraftId] = useState(initial.id);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [state, setState] = useState<SaveState>(
    initial.id ? { kind: "saved", at: null } : { kind: "idle" },
  );
  const [dirty, setDirty] = useState(false);

  const fieldsRef = useRef(initial.fields);
  const idRef = useRef(initial.id);
  // The version this editor writes; the server refuses a save to another one.
  const revisionRef = useRef(initial.revisionId ?? null);
  const editVersion = useRef(0);
  const savedVersion = useRef(0);
  const inFlight = useRef(false);
  const queued = useRef(false);
  const mounted = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;

  /** Saves now. Resolves true when everything typed so far is saved. */
  const save = useCallback(async (manual: boolean): Promise<boolean> => {
    clearTimeout(timer.current);
    if (inFlight.current) {
      queued.current = true;
      return false;
    }
    const version = editVersion.current;
    if (version === savedVersion.current && (idRef.current || !manual)) return true;

    const parsed = parseDraft(fieldsRef.current);
    if (!parsed.ok) {
      // Highlight fields only for an explicit save; autosave just says what is missing.
      if (manual) setErrors(parsed.errors);
      setState({ kind: "invalid", message: Object.values(parsed.errors)[0] ?? "Check the form." });
      return false;
    }
    setErrors({});
    inFlight.current = true;
    setState({ kind: "saving" });

    const result = await saveDraft(idRef.current, fieldsRef.current, revisionRef.current);
    inFlight.current = false;

    // This editor was replaced (another draft was opened) while the save ran.
    // Let the request finish, but leave the page's URL and state alone.
    if (!mounted.current) return result.ok;

    if (result.ok) {
      revisionRef.current = result.draft.workflow.revisionId;
      if (!idRef.current) {
        idRef.current = result.draft.id;
        setDraftId(result.draft.id);
        window.history.replaceState(null, "", `/create?edit=${encodeURIComponent(result.draft.id)}`);
      }
      savedVersion.current = version;
      setDirty(editVersion.current !== savedVersion.current);
      setState({ kind: "saved", at: new Date() });
      onSavedRef.current(result.draft);
    } else {
      if (result.errors) setErrors(result.errors);
      setState({ kind: "error", message: result.message });
    }
    if (queued.current) {
      queued.current = false;
      void save(false);
    }
    return result.ok && editVersion.current === savedVersion.current;
  }, []);

  const update = useCallback(
    (patch: Partial<DraftFields>) => {
      fieldsRef.current = { ...fieldsRef.current, ...patch };
      setFields(fieldsRef.current);
      editVersion.current += 1;
      setDirty(true);
      setErrors((current) => {
        const next = { ...current };
        for (const key of Object.keys(patch) as (keyof DraftFields)[]) delete next[key];
        return next;
      });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void save(false), AUTOSAVE_DELAY_MS);
    },
    [save],
  );

  // Warn before leaving the page with changes that are not saved yet.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  return { fields, errors, state, dirty, draftId, update, saveNow: () => save(true) };
}
