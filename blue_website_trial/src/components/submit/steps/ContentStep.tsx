"use client";

import { UploadCloud } from "lucide-react";
import type { ContentStepProps } from "./types";

export function ContentStep({ draft, update, toast }: ContentStepProps) {
  return (
    <div className="form-stack">
      <label className="field-label">
        {draft.kind === "Prompt"
          ? "Prompt text"
          : draft.kind === "Skill"
            ? "Skill documentation"
            : "Workflow steps"}
        <textarea
          rows={10}
          className="mono-input"
          value={draft.content}
          onChange={(e) => update({ content: e.target.value })}
          placeholder={
            draft.kind === "Prompt"
              ? "Use {variable} for fields people can customize."
              : draft.kind === "Skill"
                ? "Describe installation, instructions and usage."
                : "Write each step on a new line."
          }
        />
      </label>
      {draft.kind !== "Prompt" && (
        <label className="upload-zone">
          <UploadCloud size={23} />
          <span>Import a .txt or .md file into the documentation field</span>
          <input
            type="file"
            accept=".txt,.md,text/plain,text/markdown"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) {
                update({ content: await file.text() });
                toast(file.name + " imported");
              }
            }}
          />
        </label>
      )}
      <label className="field-label">
        Example input
        <textarea
          rows={3}
          value={draft.exampleInput}
          onChange={(e) => update({ exampleInput: e.target.value })}
        />
      </label>
      <label className="field-label">
        Example output
        <textarea
          rows={3}
          value={draft.exampleOutput}
          onChange={(e) => update({ exampleOutput: e.target.value })}
        />
      </label>
    </div>
  );
}
