import "dotenv/config";
import { loadConfig } from "./src/config/env.js";
import { INITIAL_PRODUCTS } from "./src/data/products.js";
import { createShoppingTools } from "./src/tools/shoppingTools.js";
import {
  createChatModel,
  createShoppingAgent,
  createShoppingResponder,
  createTavilySearchTool
} from "./src/services/shoppingAgent.js";
import { createApp } from "./src/app.js";

const config = loadConfig();

const model = createChatModel({
  apiKey: config.geminiApiKey,
  model: config.geminiModel,
  temperature: config.temperature,
  maxOutputTokens: config.maxOutputTokens
});

const internalTools = createShoppingTools(INITIAL_PRODUCTS);
const tavilySearchTool = createTavilySearchTool({
  apiKey: config.tavilyApiKey,
  maxResults: config.tavilyMaxResults,
  topic: config.tavilyTopic,
  searchDepth: config.tavilySearchDepth
});

const agent = createShoppingAgent({
  model,
  tools: [...internalTools, tavilySearchTool]
});

const respondToShoppingQuery = createShoppingResponder({ agent });
const app = createApp({ respondToShoppingQuery });

app.listen(config.port, () => {
  console.log(
    `AI Shopping Advisor running on http://localhost:${config.port} (model: ${config.geminiModel}, temperature: ${config.temperature}, maxOutputTokens: ${config.maxOutputTokens}, tavilyDepth: ${config.tavilySearchDepth})`
  );
});
