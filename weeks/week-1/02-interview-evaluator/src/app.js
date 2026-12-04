import express from "express";
import { validateEvaluationRequest } from "./services/validation.js";

/**
 * Create the Express application with an injected interview evaluator.
 * @param {{ evaluateInterviewAnswer: (input: object) => Promise<string> }} deps
 * @returns {import("express").Express}
 */
export function createApp({ evaluateInterviewAnswer }) {
  const app = express();

  app.use(express.json());

  app.post("/interview/evaluate", async (req, res) => {
    const validation = validateEvaluationRequest(req.body);
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const responseText = await evaluateInterviewAnswer(validation.value);
      if (typeof responseText !== "string" || responseText.trim().length === 0) {
        return res.status(502).json({ error: "AI service failed" });
      }

      return res.status(200).json({ response: responseText.trim() });
    } catch (error) {
      const errorCode = error?.status ?? error?.code ?? "UNKNOWN";
      console.error(`[POST /interview/evaluate] Upstream AI error (code: ${errorCode})`);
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
