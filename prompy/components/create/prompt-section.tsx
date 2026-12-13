import { LIMITS } from "@/lib/drafts/limits";
import { detectPlaceholders } from "@/lib/drafts/text";
import { TextArea } from "./fields";
import type { SectionProps } from "./types";

export function PromptSection({ fields, errors, update }: SectionProps) {
  const placeholders = detectPlaceholders(fields.body);
  return (
    <section className="form-card">
      <span className="eyebrow">02 / THE PROMPT</span>
      <h2>Show the actual method</h2>
      <TextArea
        label="Prompt text"
        value={fields.body}
        onChange={(body) => update({ body })}
        rows={12}
        maxLength={LIMITS.body}
        error={errors.body}
        placeholder="Write the reusable prompt. Mark the parts people fill in with {placeholders}."
      />
      <p className="placeholder-note" aria-live="polite">
        {placeholders.length ? (
          <>
            People will replace:{" "}
            {placeholders.map((key) => (
              <code key={key}>{`{${key}}`}</code>
            ))}
          </>
        ) : (
          "Tip: wrap anything people should change in braces, like {topic}."
        )}
      </p>
      <TextArea
        label="Usage instructions"
        value={fields.usageInstructions}
        onChange={(usageInstructions) => update({ usageInstructions })}
        rows={3}
        maxLength={LIMITS.longText}
        error={errors.usageInstructions}
        placeholder="Explain how someone should adapt and use this prompt."
      />
      <div className="form-row">
        <TextArea
          label="Requirements"
          value={fields.requirements}
          onChange={(requirements) => update({ requirements })}
          rows={3}
          maxLength={LIMITS.longText}
          error={errors.requirements}
        />
        <TextArea
          label="Limitations"
          value={fields.limitations}
          onChange={(limitations) => update({ limitations })}
          rows={3}
          maxLength={LIMITS.longText}
          error={errors.limitations}
        />
      </div>
    </section>
  );
}
