"use client";

import { ArrowUpRight } from "lucide-react";
import { artworkIndex } from "@/lib/data";
import { Art } from "@/components/art/Art";
import type { PreviewStepProps } from "./types";

export function PreviewStep({ draft, setStep }: PreviewStepProps) {
  return (
    <div className="publish-preview">
      <div className="preview-art">
        <Art index={artworkIndex(draft.category)} />
      </div>
      <span className="small-label">
        {draft.kind} · {draft.category}
      </span>
      <h3>{draft.title}</h3>
      <p>{draft.description}</p>
      <div className="pill-row">
        {draft.platforms.map((x) => (
          <span key={x}>{x}</span>
        ))}
      </div>
      <strong>{draft.priceType === "Free" ? "Free" : "$" + draft.price}</strong>
      <button className="text-link" onClick={() => setStep(1)}>
        Edit details <ArrowUpRight size={15} />
      </button>
    </div>
  );
}
