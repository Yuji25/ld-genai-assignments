import express from "express";
import { validateShoppingRequest } from "./services/validation.js";

/**
 * Create the Express application with an injected shopping responder.
 * @param {{ respondToShoppingQuery: (prompt: string) => Promise<string> }} deps
 * @returns {import("express").Express}
 */
export function createApp({ respondToShoppingQuery }) {
  const app = express();

  app.use(express.json());

  app.post("/shopping/chat", async (req, res) => {
    const validation = validateShoppingRequest(req.body);
    if (!validation.ok) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const responseText = await respondToShoppingQuery(validation.value.prompt);

      if (typeof responseText !== "string" || responseText.trim().length === 0) {
        return res.status(502).json({ error: "AI service failed" });
      }

      return res.status(200).json({ response: responseText.trim() });
    } catch (error) {
      const errorCode = error?.status ?? error?.code ?? "UNKNOWN";
      console.error(`[POST /shopping/chat] Upstream AI error (code: ${errorCode})`);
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
