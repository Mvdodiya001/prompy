"use client";

import { platforms, type Resource } from "@/lib/data";
import type { StepProps } from "./types";

export function CompatibilityStep({ draft, update }: StepProps) {
  return (
    <div className="form-stack">
      <div className="field-label">
        Compatible platforms
        <div className="check-grid">
          {platforms.map((x) => (
            <label key={x}>
              <input
                type="checkbox"
                checked={draft.platforms.includes(x)}
                onChange={() =>
                  update({
                    platforms: draft.platforms.includes(x)
                      ? draft.platforms.filter((y) => y !== x)
                      : [...draft.platforms, x],
                  })
                }
              />
              {x}
            </label>
          ))}
        </div>
      </div>
      <label className="field-label">
        Dependencies or requirements
        <input
          value={draft.dependencies}
          onChange={(e) => update({ dependencies: e.target.value })}
          placeholder="Optional"
        />
      </label>
      <label className="field-label">
        Difficulty
        <select
          value={draft.difficulty}
          onChange={(e) =>
            update({
              difficulty: e.target.value as Resource["difficulty"],
            })
          }
        >
          {["Beginner", "Intermediate", "Advanced"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
