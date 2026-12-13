"use client";

import { useId, useState } from "react";
import { X } from "lucide-react";
import { normaliseTag } from "@/lib/drafts/text";
import { Field } from "./fields";

/** Chips with a text box: Enter or comma adds, Backspace on an empty box removes the last. */
export function TagInput({
  label,
  hint,
  values,
  onChange,
  suggestions,
  max,
  error,
  placeholder,
}: {
  label: string;
  hint?: string;
  values: string[];
  onChange: (values: string[]) => void;
  suggestions: string[];
  max: number;
  error?: string;
  placeholder?: string;
}) {
  const [text, setText] = useState("");
  const listId = useId();
  const labelId = useId();
  const full = values.length >= max;

  /** Adds every part in one update, so pasted lists keep all their tags. */
  const addAll = (parts: string[]) => {
    const next = [...values];
    for (const part of parts) {
      const tag = normaliseTag(part);
      if (!tag || next.length >= max) continue;
      if (next.some((value) => normaliseTag(value)?.slug === tag.slug)) continue;
      next.push(tag.name);
    }
    setText("");
    if (next.length !== values.length) onChange(next);
  };

  return (
    <Field label={label} hint={hint ?? `up to ${max}`} error={error} group labelId={labelId}>
      <div className="tag-input">
        {values.map((value) => (
          <span key={value} className="tag-chip">
            {value}
            <button
              type="button"
              aria-label={`Remove ${value}`}
              onClick={() => onChange(values.filter((item) => item !== value))}
            >
              <X size={13} aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          value={text}
          list={listId}
          disabled={full}
          placeholder={full ? "Limit reached" : (placeholder ?? "Type and press Enter")}
          maxLength={40}
          aria-labelledby={labelId}
          aria-invalid={Boolean(error)}
          onChange={(event) => {
            const next = event.target.value;
            if (next.includes(",")) addAll(next.split(","));
            else setText(next);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addAll([text]);
            } else if (event.key === "Backspace" && !text && values.length) {
              onChange(values.slice(0, -1));
            }
          }}
          onBlur={() => text && addAll([text])}
        />
        <datalist id={listId}>
          {suggestions.map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
      </div>
    </Field>
  );
}
