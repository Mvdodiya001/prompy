"use client";

import { useState, type ReactNode } from "react";
import { Eye } from "lucide-react";
import type { DraftFields } from "@/lib/drafts/types";
import { AccessSection } from "./access-section";
import { ExampleSection } from "./example-section";
import { FoundationsSection } from "./foundations-section";
import { PreviewPanel } from "./preview-panel";
import { PromptSection } from "./prompt-section";
import { SaveBar } from "./save-bar";
import type { EditorOptions } from "./types";
import { useDraftEditor } from "./use-draft-editor";

/** The create/edit screen: Edit and Preview tabs, with a save bar under the form. */
export function DraftEditor({
  initial,
  options,
  aside,
}: {
  initial: { id: string | null; fields: DraftFields };
  options: EditorOptions;
  aside: ReactNode;
}) {
  const { fields, errors, state, dirty, update, saveNow } = useDraftEditor(initial);
  const [preview, setPreview] = useState(false);
  const sectionProps = { fields, errors, update };

  return (
    <div className="editor-layout">
      <div className="editor-main">
        <div className="editor-tabs" role="tablist" aria-label="Editor view">
          <button type="button" role="tab" aria-selected={!preview} className={!preview ? "active" : ""} onClick={() => setPreview(false)}>
            Edit
          </button>
          <button type="button" role="tab" aria-selected={preview} className={preview ? "active" : ""} onClick={() => setPreview(true)}>
            <Eye size={16} aria-hidden="true" /> Preview
          </button>
        </div>
        <form
          className="editor-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void saveNow();
          }}
        >
          {preview ? (
            <PreviewPanel fields={fields} hubName={options.hubs.find((hub) => hub.slug === fields.hub)?.name} />
          ) : (
            <>
              <FoundationsSection {...sectionProps} options={options} />
              <PromptSection {...sectionProps} />
              <ExampleSection {...sectionProps} options={options} />
              <AccessSection {...sectionProps} />
            </>
          )}
          <SaveBar state={state} dirty={dirty} />
        </form>
      </div>
      <aside className="editor-aside">{aside}</aside>
    </div>
  );
}
