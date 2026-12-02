import { ALLOWED_TONES } from "../data/policies.js";

/**
 * Check whether a value is a non-empty string after trimming whitespace.
 * @param {unknown} value
 * @returns {value is string}
 */
function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Validate the POST /support/reply request body before invoking the model.
 * Enforces strict tone matching (exact lowercase allowed values).
 * @param {unknown} body
 * @returns {{
 *   ok: true,
 *   value: { customerName: string, complaint: string, tone: string }
 * } | {
 *   ok: false,
 *   error: string
 * }}
 */
export function validateSupportRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      ok: false,
      error: "Request body must be a JSON object with customerName, complaint, and tone."
    };
  }

  const { customerName, complaint, tone } = body;

  if (!isNonEmptyString(customerName)) {
    return {
      ok: false,
      error: "customerName is required and must be a non-empty string."
    };
  }

  if (!isNonEmptyString(complaint)) {
    return {
      ok: false,
      error: "complaint is required and must be a non-empty string."
    };
  }

  if (typeof tone !== "string" || !ALLOWED_TONES.includes(tone)) {
    return {
      ok: false,
      error: `tone must be one of: ${ALLOWED_TONES.join(", ")}.`
    };
  }

  return {
    ok: true,
    value: {
      customerName: customerName.trim(),
      complaint: complaint.trim(),
      tone
    }
  };
}
