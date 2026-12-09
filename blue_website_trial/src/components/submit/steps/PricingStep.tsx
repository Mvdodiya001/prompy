"use client";

import type { StepProps } from "./types";

export function PricingStep({ draft, update }: StepProps) {
  return (
    <div className="form-stack">
      <div className="pricing-options">
        {(["Free", "Paid"] as const).map((x) => (
          <button
            key={x}
            className={draft.priceType === x ? "selected" : ""}
            onClick={() => update({ priceType: x })}
          >
            <b>{x}</b>
            <span>
              {x === "Free"
                ? "Share it with everyone."
                : "Set a one-time price."}
            </span>
          </button>
        ))}
      </div>
      {draft.priceType === "Paid" && (
        <label className="field-label">
          Price in USD
          <input
            type="number"
            min="1"
            value={draft.price}
            onChange={(e) => update({ price: e.target.value })}
            placeholder="19"
          />
        </label>
      )}
      <p className="sample-note">
        Pricing is illustrative. This frontend prototype does not process
        payments.
      </p>
    </div>
  );
}
