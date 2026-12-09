"use client";

import { Sparkles, Diamond, Route } from "lucide-react";
import type { Kind } from "@/lib/data";
import type { StepProps } from "./types";

export function TypeStep({ draft, update }: StepProps) {
  return (
    <div className="type-choice">
      {(["Prompt", "Skill", "Workflow"] as Kind[]).map((x) => (
        <button
          key={x}
          className={draft.kind === x ? "selected" : ""}
          onClick={() => update({ kind: x })}
        >
          <span>
            {x === "Prompt" ? (
              <Sparkles size={27} />
            ) : x === "Skill" ? (
              <Diamond size={27} />
            ) : (
              <Route size={27} />
            )}
          </span>
          <b>{x}</b>
          <small>
            {x === "Prompt"
              ? "A reusable instruction"
              : x === "Skill"
                ? "A structured capability"
                : "A sequence of steps"}
          </small>
        </button>
      ))}
    </div>
  );
}
