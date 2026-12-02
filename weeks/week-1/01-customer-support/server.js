import "dotenv/config";
import { loadConfig } from "./src/config/env.js";
import { createGeminiClient, createSupportResponder } from "./src/services/supportService.js";
import { createApp } from "./src/app.js";

const config = loadConfig();

const aiClient = createGeminiClient(config.geminiApiKey);
const generateSupportReply = createSupportResponder({
  aiClient,
  model: config.geminiModel,
  temperature: config.temperature,
  maxOutputTokens: config.maxOutputTokens
});

const app = createApp({ generateSupportReply });

app.listen(config.port, () => {
  console.log(
    `AI Customer Support Assistant running on http://localhost:${config.port} (model: ${config.geminiModel})`
  );
});
