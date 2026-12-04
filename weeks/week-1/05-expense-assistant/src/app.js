import express from "express";
import { validateExpenseRequest } from "./services/validation.js";

/**
 * Create the Express application with an injected expense responder.
 * @param {{ respondToExpenses: (prompt: string, options?: { authorizeAddExpense?: boolean }) => Promise<string> }} deps
 * @returns {import("express").Express}
 */
export function createApp({ respondToExpenses }) {
  const app = express();

  app.use(express.json());

  app.post("/expenses/chat", async (req, res) => {
    const validation = validateExpenseRequest(req.body);
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const responseText = await respondToExpenses(validation.value.prompt, {
        authorizeAddExpense: validation.value.authorizeAddExpense
      });

      if (typeof responseText !== "string" || responseText.trim().length === 0) {
        return res.status(502).json({ error: "AI service failed" });
      }

      return res.status(200).json({ response: responseText.trim() });
    } catch (error) {
      const errorCode = error?.status ?? error?.code ?? "UNKNOWN";
      console.error(`[POST /expenses/chat] Upstream AI error (code: ${errorCode})`);
      return res.status(502).json({ error: "AI service failed" });
    }
  });

  app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }

    return res.status(500).json({ error: "Internal server error." });
  });

  return app;
}
