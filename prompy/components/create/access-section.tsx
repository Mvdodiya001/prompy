import type { Access } from "@/lib/domain";
import { Field } from "./fields";
import type { SectionProps } from "./types";

const CHOICES: { value: Access; title: string; text: string }[] = [
  { value: "free", title: "Free to use", text: "Everyone who can see it can copy the full prompt." },
  { value: "paid", title: "Paid", text: "Buyers unlock the full prompt; everyone else sees the example." },
];

export function AccessSection({ fields, errors, update }: SectionProps) {
  return (
    <section className="form-card">
      <span className="eyebrow">04 / ACCESS & PRICE</span>
      <h2>Free or paid?</h2>
      <p>
        Your draft stays private. This is the access you intend for when it is
        published. Real payments are not connected yet, so nothing can be sold.
      </p>
      <div className="choice-grid" role="radiogroup" aria-label="Access">
        {CHOICES.map((choice) => (
          <label
            key={choice.value}
            className={fields.access === choice.value ? "choice-card selected" : "choice-card"}
          >
            <input
              type="radio"
              name="access"
              checked={fields.access === choice.value}
              onChange={() => update({ access: choice.value })}
            />
            <b>{choice.title}</b>
            <span>{choice.text}</span>
          </label>
        ))}
      </div>
      {fields.access === "paid" && (
        <Field label="Price in rupees" required hint="whole rupees" error={errors.price}>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={fields.price}
            onChange={(event) => update({ price: event.target.value })}
            placeholder="e.g. 499"
            aria-invalid={Boolean(errors.price)}
          />
        </Field>
      )}
    </section>
  );
}
