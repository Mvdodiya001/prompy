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
  const full = values.length >= max;

  const add = (raw: string) => {
    const tag = normaliseTag(raw);
    setText("");
    if (!tag || full) return;
    if (values.some((value) => normaliseTag(value)?.slug === tag.slug)) return;
    onChange([...values, tag.name]);
  };

  return (
    <Field label={label} hint={hint ?? `up to ${max}`} error={error} group>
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
          aria-invalid={Boolean(error)}
          onChange={(event) => {
            const next = event.target.value;
            if (next.includes(",")) next.split(",").forEach((part) => add(part));
            else setText(next);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add(text);
            } else if (event.key === "Backspace" && !text && values.length) {
              onChange(values.slice(0, -1));
            }
          }}
          onBlur={() => text && add(text)}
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
