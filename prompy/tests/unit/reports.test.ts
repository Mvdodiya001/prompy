import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canReportPrompt } from "@/lib/reports/eligibility";
import {
  REPORT_DETAILS_MAX,
  REPORT_DETAILS_MIN,
  REPORT_MESSAGES,
  REPORT_REASONS,
  validateReportInput,
} from "@/lib/reports/validation";

const VALID_ID = "0195f1a2-7c3b-7d4e-8f5a-123456789abc";

describe("validateReportInput", () => {
  it("accepts every valid reason with trimmed details between 10 and 2,000 characters", () => {
    for (const reason of REPORT_REASONS) {
      const result = validateReportInput({
        promptId: VALID_ID,
        reason,
        details: "   This prompt produces broken output on the sample input.   ",
      });
      assert.equal(result.ok, true);
      if (result.ok) {
        assert.equal(result.data.promptId, VALID_ID);
        assert.equal(result.data.reason, reason);
        assert.equal(result.data.details, "This prompt produces broken output on the sample input.");
      }
    }
  });

  it("accepts boundary lengths of exactly 10 and 2,000 characters", () => {
    const min = validateReportInput({
      promptId: VALID_ID,
      reason: "broken",
      details: "a".repeat(REPORT_DETAILS_MIN),
    });
    assert.equal(min.ok, true);

    const max = validateReportInput({
      promptId: VALID_ID,
      reason: "copied",
      details: "b".repeat(REPORT_DETAILS_MAX),
    });
    assert.equal(max.ok, true);
  });

  it("requires details of at least 10 non-whitespace characters for every reason", () => {
    for (const reason of REPORT_REASONS) {
      for (const bad of ["", "   ", "too short", "   123456789   "]) {
        const result = validateReportInput({ promptId: VALID_ID, reason, details: bad });
        assert.deepEqual(result, { ok: false, error: REPORT_MESSAGES.detailsRequired });
      }
    }
  });

  it("rejects details over 2,000 characters", () => {
    const result = validateReportInput({
      promptId: VALID_ID,
      reason: "spam",
      details: "x".repeat(REPORT_DETAILS_MAX + 1),
    });
    assert.deepEqual(result, { ok: false, error: REPORT_MESSAGES.detailsTooLong });
  });

  it("rejects unknown keys and non-object payloads", () => {
    assert.deepEqual(validateReportInput(null), { ok: false, error: REPORT_MESSAGES.invalidPayload });
    assert.deepEqual(validateReportInput([]), { ok: false, error: REPORT_MESSAGES.invalidPayload });
    assert.deepEqual(validateReportInput("string"), { ok: false, error: REPORT_MESSAGES.invalidPayload });
    assert.deepEqual(
      validateReportInput({
        promptId: VALID_ID,
        reason: "spam",
        details: "This is definitely spam content.",
        status: "dismissed",
      }),
      { ok: false, error: REPORT_MESSAGES.unknownField },
    );
  });

  it("rejects type confusion, invalid UUIDs and unknown reasons", () => {
    assert.deepEqual(
      validateReportInput({ promptId: "not-a-uuid", reason: "spam", details: "Valid length details here." }),
      { ok: false, error: REPORT_MESSAGES.invalidPrompt },
    );
    assert.deepEqual(
      validateReportInput({ promptId: VALID_ID, reason: "inaccurate", details: "Valid length details here." }),
      { ok: false, error: REPORT_MESSAGES.invalidReason },
    );
    assert.deepEqual(
      validateReportInput({ promptId: VALID_ID, reason: "spam", details: 1234567890 }),
      { ok: false, error: REPORT_MESSAGES.detailsRequired },
    );
    assert.deepEqual(
      validateReportInput({ promptId: VALID_ID, reason: { toString: () => "spam" }, details: "Valid length details." }),
      { ok: false, error: REPORT_MESSAGES.invalidReason },
    );
  });
});

describe("canReportPrompt", () => {
  it("never allows an owner to report their own prompt", () => {
    assert.equal(canReportPrompt({ isOwner: true, listed: true, entitled: false }), false);
    assert.equal(canReportPrompt({ isOwner: true, listed: false, entitled: true }), false);
  });

  it("allows non-owners to report publicly listed prompts or entitled archived prompts", () => {
    assert.equal(canReportPrompt({ isOwner: false, listed: true, entitled: false }), true);
    assert.equal(canReportPrompt({ isOwner: false, listed: false, entitled: true }), true);
    assert.equal(canReportPrompt({ isOwner: false, listed: true, entitled: true }), true);
    assert.equal(canReportPrompt({ isOwner: false, listed: false, entitled: false }), false);
  });
});
