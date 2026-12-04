/**
 * Validate incoming POST /expenses/chat request payload before calling the AI agent.
 * @param {unknown} body
 * @returns {{ ok: true, value: { prompt: string, authorizeAddExpense: boolean } } | { ok: false, error: string }}
 */
export function validateExpenseRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const { prompt, authorizeAddExpense } = body;
  if (typeof prompt !== "string" || prompt.trim().length === 0) {
    return { ok: false, error: "Field 'prompt' must be a non-empty string." };
  }

  if (authorizeAddExpense !== undefined && typeof authorizeAddExpense !== "boolean") {
    return { ok: false, error: "Field 'authorizeAddExpense' must be a boolean when provided." };
  }

  return {
    ok: true,
    value: {
      prompt: prompt.trim(),
      authorizeAddExpense: authorizeAddExpense === true
    }
  };
}
