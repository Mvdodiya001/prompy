"use client";

import { categories } from "@/lib/data";
import type { StepProps } from "./types";

export function EssentialsStep({ draft, update }: StepProps) {
  return (
    <div className="form-stack">
      <label className="field-label">
        Title
        <input
          value={draft.title}
          onChange={(e) => update({ title: e.target.value })}
          placeholder="Give your resource a memorable name"
        />
      </label>
      <label className="field-label">
        Description
        <textarea
          rows={4}
          value={draft.description}
          onChange={(e) => update({ description: e.target.value })}
          placeholder="What does it help people accomplish?"
        />
      </label>
      <label className="field-label">
        Category
        <select
          value={draft.category}
          onChange={(e) => update({ category: e.target.value })}
        >
          {categories.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label className="field-label">
        Tags, separated by commas
        <input
          value={draft.tags}
          onChange={(e) => update({ tags: e.target.value })}
          placeholder="strategy, planning, research"
        />
      </label>
    </div>
  );
}
