/**
 * Validate the incoming HTTP request body for POST /helpdesk/chat.
 * Rejects missing, non-object, wrong-type, empty, or whitespace-only prompts.
 * @param {unknown} body
 * @returns {{ ok: true, value: { prompt: string } } | { ok: false, error: string }}
 */
export function validateHelpdeskRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const { prompt } = body;
  if (typeof prompt !== "string") {
    return { ok: false, error: "Field 'prompt' is required and must be a string." };
  }

  const trimmed = prompt.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: "Field 'prompt' must be a non-empty string." };
  }

  return {
    ok: true,
    value: { prompt: trimmed }
  };
}
