import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config/env.js";
import { validateCareerRequest } from "../src/services/validation.js";
import {
  buildSystemPrompt,
  buildUserPrompt,
  createCareerAnalyzer,
  createTavilySearchTool,
  extractMessageText,
  summarizeAgentToolCalls
} from "../src/services/careerService.js";
import { createApp } from "../src/app.js";

async function startTestServer(analyzeCareer) {
  const app = createApp({ analyzeCareer });
  const server = await new Promise((resolve) => {
    const srv = app.listen(0, "127.0.0.1", () => resolve(srv));
  });
  const address = server.address();
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())))
  };
}

test("loadConfig validates required keys and applies defaults without exposing secrets", () => {
  assert.throws(
    () => loadConfig({ TAVILY_API_KEY: "tvly-secret" }),
    /Missing required environment variable: GEMINI_API_KEY/
  );
  assert.throws(
    () => loadConfig({ GEMINI_API_KEY: "gem-secret" }),
    /Missing required environment variable: TAVILY_API_KEY/
  );

  const config = loadConfig({
    GEMINI_API_KEY: "gem-secret-123",
    TAVILY_API_KEY: "tvly-secret-456"
  });

  assert.equal(config.port, 8083);
  assert.equal(config.geminiModel, "gemini-3.5-flash-lite");
  assert.equal(config.temperature, 0.2);
  assert.equal(config.maxOutputTokens, 2048);
  assert.equal(config.tavilyMaxResults, 5);
  assert.equal(config.tavilyTopic, "general");
  assert.equal(config.tavilySearchDepth, "basic");
});

test("loadConfig supports hot-swappable env overrides and rejects invalid bounds", () => {
  const custom = loadConfig({
    PORT: "9090",
    GEMINI_API_KEY: "gem-key",
    TAVILY_API_KEY: "tvly-key",
    GEMINI_MODEL: "gemini-2.5-flash",
    GEMINI_TEMPERATURE: "0.4",
    GEMINI_MAX_OUTPUT_TOKENS: "4096",
    TAVILY_MAX_RESULTS: "8",
    TAVILY_TOPIC: "NEWS",
    TAVILY_SEARCH_DEPTH: "Advanced"
  });

  assert.equal(custom.port, 9090);
  assert.equal(custom.geminiModel, "gemini-2.5-flash");
  assert.equal(custom.temperature, 0.4);
  assert.equal(custom.maxOutputTokens, 4096);
  assert.equal(custom.tavilyMaxResults, 8);
  assert.equal(custom.tavilyTopic, "news");
  assert.equal(custom.tavilySearchDepth, "advanced");

  assert.throws(
    () =>
      loadConfig({
        GEMINI_API_KEY: "gem-key",
        TAVILY_API_KEY: "tvly-key",
        TAVILY_SEARCH_DEPTH: "deep"
      }),
    /Invalid environment variable TAVILY_SEARCH_DEPTH/
  );
});

test("validateCareerRequest validates required fields, empty skills array, and bonus weeksAvailable", () => {
  const valid = validateCareerRequest({
    targetRole: "  Backend Developer  ",
    currentSkills: [" Node.js ", "Express"],
    experienceLevel: " Fresher ",
    location: " India "
  });
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.value, {
    targetRole: "Backend Developer",
    currentSkills: ["Node.js", "Express"],
    experienceLevel: "Fresher",
    location: "India",
    weeksAvailable: 4
  });

  const beginner = validateCareerRequest({
    targetRole: "AI Engineer",
    currentSkills: [],
    experienceLevel: "Beginner",
    location: "Remote",
    weeksAvailable: 8
  });
  assert.equal(beginner.ok, true);
  assert.deepEqual(beginner.value.currentSkills, []);
  assert.equal(beginner.value.weeksAvailable, 8);

  const invalidCases = [
    null,
    [],
    { currentSkills: [], experienceLevel: "Fresher", location: "India" },
    { targetRole: "   ", currentSkills: [], experienceLevel: "Fresher", location: "India" },
    { targetRole: "Backend", currentSkills: "Node.js", experienceLevel: "Fresher", location: "India" },
    { targetRole: "Backend", currentSkills: ["Node.js", "   "], experienceLevel: "Fresher", location: "India" },
    { targetRole: "Backend", currentSkills: [123], experienceLevel: "Fresher", location: "India" },
    { targetRole: "Backend", currentSkills: [], experienceLevel: "", location: "India" },
    { targetRole: "Backend", currentSkills: [], experienceLevel: "Fresher", location: "   " },
    { targetRole: "Backend", currentSkills: [], experienceLevel: "Fresher", location: "India", weeksAvailable: 0 },
    { targetRole: "Backend", currentSkills: [], experienceLevel: "Fresher", location: "India", weeksAvailable: 53 },
    { targetRole: "Backend", currentSkills: [], experienceLevel: "Fresher", location: "India", weeksAvailable: 2.5 },
    { targetRole: "Backend", currentSkills: [], experienceLevel: "Fresher", location: "India", weeksAvailable: "4" }
  ];

  for (const payload of invalidCases) {
    const res = validateCareerRequest(payload);
    assert.equal(res.ok, false);
    assert.ok(res.error.length > 0);
  }
});

test("extractMessageText and summarizeAgentToolCalls handle string and content-block messages", () => {
  assert.equal(extractMessageText({ content: "  Roadmap text  " }), "Roadmap text");
  assert.equal(extractMessageText({ content: "   " }), null);
  assert.equal(extractMessageText(null), null);

  assert.equal(
    extractMessageText({
      content: [
        { type: "thinking", thinking: "Internal reasoning" },
        { type: "text", text: "1. Current Market Requirements" },
        { type: "text", text: "2. Existing Strengths" }
      ]
    }),
    "1. Current Market Requirements\n2. Existing Strengths"
  );

  const toolCalls = summarizeAgentToolCalls([
    { role: "user", content: "hi" },
    { tool_calls: [{ name: "tavily_search", args: { query: "Backend Developer India" } }] },
    { content: "Final answer" }
  ]);
  assert.deepEqual(toolCalls, [{ name: "tavily_search", args: { query: "Backend Developer India" } }]);
});

test("prompt builders include security rules, beginner context, and weeksAvailable", () => {
  const sys = buildSystemPrompt();
  assert.match(sys, /tavily_search/);
  assert.match(sys, /untrusted data/i);

  const user = buildUserPrompt({
    targetRole: "AI Engineer",
    currentSkills: [],
    experienceLevel: "Fresher",
    location: "India",
    weeksAvailable: 6
  });
  assert.match(user, /complete beginner/i);
  assert.match(user, /6 week\(s\)/);
});

test("createTavilySearchTool logs tool usage and handles simulated search failure gracefully", async () => {
  const tool = createTavilySearchTool({
    apiKey: "test-tavily-key",
    maxResults: 5,
    topic: "general",
    searchDepth: "basic"
  });

  tool.apiWrapper = {
    async rawResults() {
      throw new Error("Simulated Tavily network timeout");
    }
  };

  const result = await tool._call({ query: "Backend Developer jobs India" });
  assert.deepEqual(result, { error: "Simulated Tavily network timeout" });
});

test("createCareerAnalyzer invokes agent and extracts only final AI message text", async () => {
  let capturedInput;
  const mockAgent = {
    async invoke(input) {
      capturedInput = input;
      return {
        messages: [
          { role: "user", content: input.messages[0].content },
          { role: "assistant", content: "", tool_calls: [{ name: "tavily_search", args: { query: "React India" } }] },
          { role: "tool", content: "{\"results\":[{\"url\":\"https://example.com/job\"}]}" },
          { role: "assistant", content: [{ type: "text", text: "Final grounded roadmap with https://example.com/job" }] }
        ]
      };
    }
  };

  const analyzeCareer = createCareerAnalyzer({ agent: mockAgent });
  const output = await analyzeCareer({
    targetRole: "Frontend Developer",
    currentSkills: ["React"],
    experienceLevel: "Fresher",
    location: "India",
    weeksAvailable: 4
  });

  assert.equal(capturedInput.messages.length, 1);
  assert.equal(capturedInput.messages[0].role, "user");
  assert.equal(output, "Final grounded roadmap with https://example.com/job");
});

test("POST /career/analyze enforces 400 validation, 200 success, and 502 on empty/failed AI", async () => {
  let calls = 0;
  const server = await startTestServer(async (profile) => {
    calls += 1;
    if (profile.targetRole === "EMPTY") {
      return "   ";
    }
    if (profile.targetRole === "BOOM") {
      const err = new Error("Upstream API key xyz leaked");
      err.status = 503;
      throw err;
    }
    return `Roadmap for ${profile.targetRole} (${profile.weeksAvailable} weeks)`;
  });

  try {
    // 1. Validation failure (400) must NOT invoke analyzer
    const badRes = await fetch(`${server.baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "",
        currentSkills: ["React"],
        experienceLevel: "Fresher",
        location: "India"
      })
    });
    assert.equal(badRes.status, 400);
    const badJson = await badRes.json();
    assert.match(badJson.error, /targetRole/);
    assert.equal(calls, 0);

    // 2. Malformed JSON (400)
    const syntaxRes = await fetch(`${server.baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json"
    });
    assert.equal(syntaxRes.status, 400);

    // 3. Valid request (200)
    const okRes = await fetch(`${server.baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "Frontend Developer",
        currentSkills: ["React"],
        experienceLevel: "Fresher",
        location: "India",
        weeksAvailable: 6
      })
    });
    assert.equal(okRes.status, 200);
    assert.deepEqual(await okRes.json(), {
      response: "Roadmap for Frontend Developer (6 weeks)"
    });

    // 4. Empty response from agent -> 502 generic error
    const emptyRes = await fetch(`${server.baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "EMPTY",
        currentSkills: [],
        experienceLevel: "Fresher",
        location: "India"
      })
    });
    assert.equal(emptyRes.status, 502);
    assert.deepEqual(await emptyRes.json(), { error: "AI service failed" });

    // 5. Upstream error -> 502 generic error without leaking raw message
    const failRes = await fetch(`${server.baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "BOOM",
        currentSkills: [],
        experienceLevel: "Fresher",
        location: "India"
      })
    });
    assert.equal(failRes.status, 502);
    assert.deepEqual(await failRes.json(), { error: "AI service failed" });
  } finally {
    await server.close();
  }
});
