import { LIMITS } from "@/lib/drafts/limits";
import { LANGUAGE_CODES } from "@/lib/drafts/options";
import { languageName } from "@/lib/discovery/query";
import { SelectField, TextArea, TextField } from "./fields";
import { TagInput } from "./tag-input";
import type { EditorOptions, SectionProps } from "./types";

export function FoundationsSection({
  fields,
  errors,
  update,
  options,
}: SectionProps & { options: EditorOptions }) {
  return (
    <section className="form-card">
      <span className="eyebrow">01 / FOUNDATIONS</span>
      <h2>What does it help with?</h2>
      <TextField
        label="Title"
        required
        value={fields.title}
        onChange={(title) => update({ title })}
        maxLength={LIMITS.title}
        error={errors.title}
        placeholder="e.g. Turn lecture notes into a revision map"
      />
      <TextArea
        label="Short description"
        value={fields.summary}
        onChange={(summary) => update({ summary })}
        maxLength={LIMITS.summary}
        rows={3}
        error={errors.summary}
        placeholder="Describe the task and the expected result."
      />
      <div className="form-row">
        <SelectField
          label="Hub"
          value={fields.hub}
          onChange={(hub) => update({ hub })}
          emptyLabel="Choose a hub"
          options={options.hubs.map((hub) => ({ value: hub.slug, label: hub.name }))}
          error={errors.hub}
        />
        <SelectField
          label="Language"
          value={fields.language}
          onChange={(language) => update({ language })}
          options={LANGUAGE_CODES.map((code) => ({ value: code, label: languageName(code) }))}
          error={errors.language}
        />
      </div>
      <TagInput
        label="Tags"
        values={fields.tags}
        onChange={(tags) => update({ tags })}
        suggestions={options.topics}
        max={LIMITS.tags}
        error={errors.tags}
        placeholder="revision, study, active recall"
      />
    </section>
  );
}
