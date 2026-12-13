"use client";

import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Eye } from "lucide-react";

export type EditorView = "edit" | "preview";
const VIEWS: EditorView[] = ["edit", "preview"];

/**
 * Edit / Preview tabs following the WAI-ARIA tabs pattern: arrow keys, Home and
 * End move between tabs, only the selected tab is in the Tab sequence, and the
 * content is a linked tabpanel.
 */
export function EditorTabs({
  view,
  onChange,
  children,
}: {
  view: EditorView;
  onChange: (view: EditorView) => void;
  children: ReactNode;
}) {
  const base = useId();
  const refs = useRef<Record<EditorView, HTMLButtonElement | null>>({ edit: null, preview: null });
  const tabId = (item: EditorView) => `${base}-tab-${item}`;
  const panelId = `${base}-panel`;

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = VIEWS.indexOf(view);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % VIEWS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + VIEWS.length) % VIEWS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = VIEWS.length - 1;
    else return;
    event.preventDefault();
    onChange(VIEWS[next]!);
    refs.current[VIEWS[next]!]?.focus();
  };

  return (
    <>
      <div className="editor-tabs" role="tablist" aria-label="Editor view">
        {VIEWS.map((item) => (
          <button
            key={item}
            ref={(node) => {
              refs.current[item] = node;
            }}
            type="button"
            role="tab"
            id={tabId(item)}
            aria-selected={view === item}
            aria-controls={panelId}
            tabIndex={view === item ? 0 : -1}
            className={view === item ? "active" : ""}
            onClick={() => onChange(item)}
            onKeyDown={onKeyDown}
          >
            {item === "preview" ? (
              <>
                <Eye size={16} aria-hidden="true" /> Preview
              </>
            ) : (
              "Edit"
            )}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={panelId} aria-labelledby={tabId(view)} className="editor-panel">
        {children}
      </div>
    </>
  );
}
