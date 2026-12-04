import "dotenv/config";
import { loadConfig } from "./src/config/env.js";
import {
  createCareerAnalyzer,
  createCareerResearchAgent,
  createChatModel,
  createTavilySearchTool
} from "./src/services/careerService.js";
import { createApp } from "./src/app.js";

const config = loadConfig();

const model = createChatModel({
  apiKey: config.geminiApiKey,
  model: config.geminiModel,
  temperature: config.temperature,
  maxOutputTokens: config.maxOutputTokens
});

const searchTool = createTavilySearchTool({
  apiKey: config.tavilyApiKey,
  maxResults: config.tavilyMaxResults,
  topic: config.tavilyTopic,
  searchDepth: config.tavilySearchDepth
});

const agent = createCareerResearchAgent({ model, searchTool });
const analyzeCareer = createCareerAnalyzer({ agent });
const app = createApp({ analyzeCareer });

app.listen(config.port, () => {
  console.log(
    `AI Career Research Assistant running on http://localhost:${config.port} (model: ${config.geminiModel}, tavilyMaxResults: ${config.tavilyMaxResults})`
  );
});
