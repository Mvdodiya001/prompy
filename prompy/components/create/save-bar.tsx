import { AlertTriangle, Check, Loader2, Save } from "lucide-react";
import type { SaveState } from "./use-draft-editor";

function status(state: SaveState, dirty: boolean) {
  switch (state.kind) {
    case "saving":
      return { icon: <Loader2 size={16} className="spin" aria-hidden="true" />, text: "Saving…", tone: "" };
    case "saved":
      return {
        icon: <Check size={16} aria-hidden="true" />,
        text: dirty
          ? "Unsaved changes"
          : state.at
            ? `Saved at ${state.at.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`
            : "All changes saved",
        tone: dirty ? "" : "success-text",
      };
    case "invalid":
      return { icon: <AlertTriangle size={16} aria-hidden="true" />, text: "Not saved yet. Fix the highlighted fields.", tone: "form-error" };
    case "error":
      return { icon: <AlertTriangle size={16} aria-hidden="true" />, text: state.message, tone: "form-error" };
    default:
      return { icon: null, text: "Add a title and your work saves automatically.", tone: "" };
  }
}

/** Status line and Save button. The button submits the editor form. */
export function SaveBar({ state, dirty }: { state: SaveState; dirty: boolean }) {
  const { icon, text, tone } = status(state, dirty);
  return (
    <div className="editor-actions save-bar">
      <p role="status" className={`save-status ${tone}`}>
        {icon} {text}
      </p>
      <button type="submit" className="button button-dark" disabled={state.kind === "saving"}>
        <Save size={16} aria-hidden="true" /> Save draft
      </button>
    </div>
  );
}
