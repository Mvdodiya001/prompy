"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveDraft } from "@/lib/drafts/client";
import type { DraftFields } from "@/lib/drafts/types";
import { parseDraft, type FieldErrors } from "@/lib/drafts/validation";

export type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; at: Date | null }
  | { kind: "invalid" }
  | { kind: "error"; message: string };

const AUTOSAVE_DELAY_MS = 2000;

/**
 * Form state, validation and saving for the editor. Saves are serialised:
 * edits made while a save is running are saved right after it finishes.
 */
export function useDraftEditor(initial: { id: string | null; fields: DraftFields }) {
  const [fields, setFields] = useState(initial.fields);
  const [draftId, setDraftId] = useState(initial.id);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [state, setState] = useState<SaveState>(
    initial.id ? { kind: "saved", at: null } : { kind: "idle" },
  );
  const [dirty, setDirty] = useState(false);

  const fieldsRef = useRef(initial.fields);
  const idRef = useRef(initial.id);
  const editVersion = useRef(0);
  const savedVersion = useRef(0);
  const inFlight = useRef(false);
  const queued = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const save = useCallback(async (manual: boolean): Promise<void> => {
    clearTimeout(timer.current);
    if (inFlight.current) {
      queued.current = true;
      return;
    }
    const version = editVersion.current;
    if (!manual && version === savedVersion.current) return;

    const parsed = parseDraft(fieldsRef.current);
    if (!parsed.ok) {
      if (manual) setErrors(parsed.errors);
      setState({ kind: "invalid" });
      return;
    }
    setErrors({});
    inFlight.current = true;
    setState({ kind: "saving" });

    const result = await saveDraft(idRef.current, fieldsRef.current);
    inFlight.current = false;

    if (result.ok) {
      if (!idRef.current) {
        idRef.current = result.draft.id;
        setDraftId(result.draft.id);
        window.history.replaceState(null, "", `/create?edit=${encodeURIComponent(result.draft.id)}`);
      }
      savedVersion.current = version;
      setDirty(editVersion.current !== savedVersion.current);
      setState({ kind: "saved", at: new Date() });
    } else {
      if (result.errors) setErrors(result.errors);
      setState({ kind: "error", message: result.message });
    }
    if (queued.current) {
      queued.current = false;
      void save(false);
    }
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

  // Warn before leaving with changes that are not saved yet.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { fields, errors, state, dirty, draftId, update, saveNow: () => save(true) };
}
