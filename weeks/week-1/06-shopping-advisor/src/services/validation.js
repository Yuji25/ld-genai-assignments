/**
 * Validate the incoming request body for POST /shopping/chat.
 * @param {unknown} body
 * @returns {{ ok: true, value: { prompt: string } } | { ok: false, error: string }}
 */
export function validateShoppingRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  if (typeof body.prompt !== "string" || body.prompt.trim().length === 0) {
    return { ok: false, error: "Field 'prompt' must be a non-empty string." };
  }

  return {
    ok: true,
    value: {
      prompt: body.prompt.trim()
    }
  };
}
