import "dotenv/config";
import { loadConfig } from "./src/config/env.js";
import { createChatModel, createInterviewEvaluator } from "./src/services/interviewService.js";
import { createApp } from "./src/app.js";

const config = loadConfig();

const llm = createChatModel({
  apiKey: config.geminiApiKey,
  model: config.geminiModel,
  temperature: config.temperature,
  maxOutputTokens: config.maxOutputTokens
});

const evaluateInterviewAnswer = createInterviewEvaluator({ llm });
const app = createApp({ evaluateInterviewAnswer });

app.listen(config.port, () => {
  console.log(
    `AI Interview Feedback System running on http://localhost:${config.port} (model: ${config.geminiModel})`
  );
});
