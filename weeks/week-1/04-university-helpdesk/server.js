import "dotenv/config";
import { loadConfig } from "./src/config/env.js";
import { createUniversityInformationTool } from "./src/tools/universityTool.js";
import {
  createChatModel,
  createHelpdeskAgent,
  createHelpdeskResponder
} from "./src/services/helpdeskAgent.js";
import { createApp } from "./src/app.js";

const config = loadConfig();

const model = createChatModel({
  apiKey: config.geminiApiKey,
  model: config.geminiModel,
  temperature: config.temperature,
  maxOutputTokens: config.maxOutputTokens
});

const universityTool = createUniversityInformationTool();
const agent = createHelpdeskAgent({ model, universityTool });
const respondToHelpdesk = createHelpdeskResponder({ agent });
const app = createApp({ respondToHelpdesk });

app.listen(config.port, () => {
  console.log(
    `AI University Helpdesk Agent running on http://localhost:${config.port} (model: ${config.geminiModel}, temperature: ${config.temperature}, maxOutputTokens: ${config.maxOutputTokens})`
  );
});
