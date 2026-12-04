import "dotenv/config";
import { loadConfig } from "./src/config/env.js";
import { createExpenseStore } from "./src/data/expenses.js";
import { createExpenseTools } from "./src/tools/expenseTools.js";
import {
  createChatModel,
  createExpenseAgent,
  createExpenseResponder
} from "./src/services/expenseAgent.js";
import { createApp } from "./src/app.js";

const config = loadConfig();

const model = createChatModel({
  apiKey: config.geminiApiKey,
  model: config.geminiModel,
  temperature: config.temperature,
  maxOutputTokens: config.maxOutputTokens
});

const store = createExpenseStore();
const tools = createExpenseTools(store);
const agent = createExpenseAgent({ model, tools });
const respondToExpenses = createExpenseResponder({ agent });
const app = createApp({ respondToExpenses });

app.listen(config.port, () => {
  console.log(
    `AI Smart Expense Assistant running on http://localhost:${config.port} (model: ${config.geminiModel}, temperature: ${config.temperature}, maxOutputTokens: ${config.maxOutputTokens})`
  );
});
