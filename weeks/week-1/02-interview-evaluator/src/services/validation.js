import { ALLOWED_DIFFICULTIES } from "../data/rubric.js";

/**
 * Check whether a value is a non-empty string after trimming whitespace.
 * @param {unknown} value
 * @returns {value is string}
 */
function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Validate the POST /interview/evaluate request body before invoking the model.
 * @param {unknown} body
 * @returns {{
 *   ok: true,
 *   value: {
 *     topic: string,
 *     difficulty: string,
 *     question: string,
 *     candidateAnswer: string,
 *     referenceAnswer?: string
 *   }
 * } | {
 *   ok: false,
 *   error: string
 * }}
 */
export function validateEvaluationRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      ok: false,
      error: "Request body must be a JSON object with topic, difficulty, question, and candidateAnswer."
    };
  }

  const { topic, difficulty, question, candidateAnswer, referenceAnswer } = body;

  if (!isNonEmptyString(topic)) {
    return {
      ok: false,
      error: "topic is required and must be a non-empty string."
    };
  }

  if (!isNonEmptyString(difficulty)) {
    return {
      ok: false,
      error: "difficulty is required and must be a non-empty string."
    };
  }

  const normalizedDifficulty = difficulty.trim().toLowerCase();
  if (!ALLOWED_DIFFICULTIES.includes(normalizedDifficulty)) {
    return {
      ok: false,
      error: `difficulty must be one of: ${ALLOWED_DIFFICULTIES.join(", ")}.`
    };
  }

  if (!isNonEmptyString(question)) {
    return {
      ok: false,
      error: "question is required and must be a non-empty string."
    };
  }

  if (!isNonEmptyString(candidateAnswer)) {
    return {
      ok: false,
      error: "candidateAnswer is required and must be a non-empty string."
    };
  }

  const hasReferenceAnswer = Object.hasOwn(body, "referenceAnswer") && referenceAnswer !== undefined;
  if (hasReferenceAnswer && !isNonEmptyString(referenceAnswer)) {
    return {
      ok: false,
      error: "referenceAnswer, when provided, must be a non-empty string."
    };
  }

  const normalized = {
    topic: topic.trim(),
    difficulty: normalizedDifficulty,
    question: question.trim(),
    candidateAnswer: candidateAnswer.trim()
  };

  if (hasReferenceAnswer) {
    normalized.referenceAnswer = referenceAnswer.trim();
  }

  return {
    ok: true,
    value: normalized
  };
}
