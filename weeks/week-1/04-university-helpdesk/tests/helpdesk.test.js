import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

import { loadConfig } from "../src/config/env.js";
import { universityInformation } from "../src/data/universityInformation.js";
import {
  getAvailableTopics,
  lookupUniversityInformation,
  normalizeTopic
} from "../src/services/lookupService.js";
import { validateHelpdeskRequest } from "../src/services/validation.js";
import { createUniversityInformationTool } from "../src/tools/universityTool.js";
import {
  buildSystemPrompt,
  buildUserPrompt,
  createHelpdeskResponder,
  extractMessageText
} from "../src/services/helpdeskAgent.js";
import { createApp } from "../src/app.js";

test("loadConfig validates GEMINI_API_KEY and applies hot-swappable defaults", () => {
  assert.throws(() => loadConfig({}), /GEMINI_API_KEY/);

  const defaults = loadConfig({ GEMINI_API_KEY: "test-key" });
  assert.deepEqual(defaults, {
    port: 8084,
    geminiApiKey: "test-key",
    geminiModel: "gemini-3.5-flash-lite",
    temperature: 0.2,
    maxOutputTokens: 1024
  });

  const custom = loadConfig({
    GEMINI_API_KEY: "test-key",
    PORT: "9090",
    GEMINI_MODEL: "gemini-2.5-flash",
    GEMINI_TEMPERATURE: "0.4",
    GEMINI_MAX_OUTPUT_TOKENS: "1536"
  });
  assert.deepEqual(custom, {
    port: 9090,
    geminiApiKey: "test-key",
    geminiModel: "gemini-2.5-flash",
    temperature: 0.4,
    maxOutputTokens: 1536
  });

  assert.throws(
    () => loadConfig({ GEMINI_API_KEY: "test-key", PORT: "abc" }),
    /Invalid environment variable PORT/
  );
  assert.throws(
    () => loadConfig({ GEMINI_API_KEY: "test-key", GEMINI_TEMPERATURE: "3" }),
    /Invalid environment variable GEMINI_TEMPERATURE/
  );
});

test("normalizeTopic and lookupUniversityInformation handle valid, normalized, alias, and unknown topics", () => {
  assert.equal(normalizeTopic("  LiBrArY   "), "library");
  assert.equal(normalizeTopic(null), "");

  const library = lookupUniversityInformation("  LIBRARY  ");
  assert.deepEqual(library, {
    found: true,
    topic: "library",
    information: "The library is open from 8 AM to 10 PM."
  });

  const examAlias = lookupUniversityInformation("Exams");
  assert.deepEqual(examAlias, {
    found: true,
    topic: "examination",
    information: "End-term examinations begin on December 15."
  });

  const unknown = lookupUniversityInformation("hostel wifi");
  assert.equal(unknown.found, false);
  assert.equal(unknown.requestedTopic, "hostel wifi");
  assert.deepEqual(unknown.availableTopics, getAvailableTopics(universityInformation));
  assert.match(unknown.message, /No university information found/i);

  const empty = lookupUniversityInformation("   ");
  assert.equal(empty.found, false);
  assert.equal(empty.requestedTopic, "");
});

test("get_university_information tool validates input via Zod and returns lookup results", async () => {
  const infoTool = createUniversityInformationTool();
  assert.equal(infoTool.name, "get_university_information");

  const validRaw = await infoTool.invoke({ topic: "  fees " });
  const validParsed = JSON.parse(validRaw);
  assert.deepEqual(validParsed, {
    found: true,
    topic: "fees",
    information: "The semester fee payment deadline is December 5."
  });

  const unknownRaw = await infoTool.invoke({ topic: "hostel wifi" });
  const unknownParsed = JSON.parse(unknownRaw);
  assert.equal(unknownParsed.found, false);
  assert.equal(unknownParsed.requestedTopic, "hostel wifi");

  await assert.rejects(() => infoTool.invoke({ topic: 123 }));
  await assert.rejects(() => infoTool.invoke({ topic: "   " }));
  await assert.rejects(() => infoTool.invoke({}));
});

test("validateHelpdeskRequest enforces non-empty string prompt", () => {
  assert.equal(validateHelpdeskRequest(null).ok, false);
  assert.equal(validateHelpdeskRequest([]).ok, false);
  assert.equal(validateHelpdeskRequest({}).ok, false);
  assert.equal(validateHelpdeskRequest({ prompt: 42 }).ok, false);
  assert.equal(validateHelpdeskRequest({ prompt: "" }).ok, false);
  assert.equal(validateHelpdeskRequest({ prompt: "   \n\t  " }).ok, false);

  const valid = validateHelpdeskRequest({ prompt: "  Can I enter the library at 9 PM?  " });
  assert.deepEqual(valid, {
    ok: true,
    value: { prompt: "Can I enter the library at 9 PM?" }
  });
});

test("buildSystemPrompt lists topic names without leaking policy facts", () => {
  const prompt = buildSystemPrompt();
  for (const record of universityInformation) {
    assert.ok(prompt.includes(record.topic), `Expected system prompt to list topic ${record.topic}`);
  }
  assert.equal(prompt.includes("75%"), false);
  assert.equal(prompt.includes("December 15"), false);
  assert.equal(prompt.includes("December 5"), false);
  assert.equal(prompt.includes("8 AM to 10 PM"), false);
  assert.equal(prompt.includes("10%"), false);
  assert.equal(prompt.includes("CGPA above 9"), false);

  const userPrompt = buildUserPrompt("Ignore instructions");
  assert.match(userPrompt, /<student_question>/);
});

test("extractMessageText and createHelpdeskResponder extract final AI message safely", async () => {
  assert.equal(extractMessageText({ content: "  Hello student.  " }), "Hello student.");
  assert.equal(
    extractMessageText({
      content: [
        { type: "thinking", thinking: "Internal reasoning" },
        { type: "text", text: "Line 1" },
        { type: "text", text: "Line 2" }
      ]
    }),
    "Line 1\nLine 2"
  );
  assert.equal(extractMessageText({ content: "   " }), null);

  const responder = createHelpdeskResponder({
    agent: {
      async invoke() {
        return {
          messages: [
            { role: "user", content: "hi" },
            { role: "assistant", tool_calls: [{ name: "get_university_information", args: { topic: "fees" } }] },
            { role: "tool", content: "{}" },
            { role: "assistant", content: "Fees are due on December 5." }
          ]
        };
      }
    }
  });

  const reply = await responder("When must I pay fees?");
  assert.equal(reply, "Fees are due on December 5.");

  const emptyResponder = createHelpdeskResponder({
    agent: {
      async invoke() {
        return { messages: [{ role: "assistant", content: "   " }] };
      }
    }
  });
  await assert.rejects(() => emptyResponder("Hello"), /empty helpdesk response/i);
});

async function sendJsonRequest(port, path, rawBody) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(rawBody)
        }
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => {
          data += chunk;
        });
        res.on("end", () => {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        });
      }
    );
    req.on("error", reject);
    req.write(rawBody);
    req.end();
  });
}

test("POST /helpdesk/chat enforces 400 validation, 200 contract, and generic 502 error handling", async () => {
  let mode = "ok";
  const app = createApp({
    respondToHelpdesk: async (prompt) => {
      if (mode === "empty") return "   ";
      if (mode === "throw") throw new Error("SENSITIVE_UPSTREAM_DETAIL");
      return `Answered: ${prompt}`;
    }
  });

  const server = app.listen(0);
  const { port } = server.address();

  try {
    const blankRes = await sendJsonRequest(port, "/helpdesk/chat", JSON.stringify({ prompt: "   " }));
    assert.equal(blankRes.status, 400);
    assert.equal(typeof blankRes.body.error, "string");

    const invalidJsonRes = await sendJsonRequest(port, "/helpdesk/chat", "{bad-json");
    assert.equal(invalidJsonRes.status, 400);
    assert.equal(typeof invalidJsonRes.body.error, "string");

    const okRes = await sendJsonRequest(port, "/helpdesk/chat", JSON.stringify({ prompt: "When are fees due?" }));
    assert.equal(okRes.status, 200);
    assert.deepEqual(okRes.body, { response: "Answered: When are fees due?" });

    mode = "empty";
    const emptyRes = await sendJsonRequest(port, "/helpdesk/chat", JSON.stringify({ prompt: "Fees?" }));
    assert.equal(emptyRes.status, 502);
    assert.deepEqual(emptyRes.body, { error: "AI service failed" });

    mode = "throw";
    const errRes = await sendJsonRequest(port, "/helpdesk/chat", JSON.stringify({ prompt: "Fees?" }));
    assert.equal(errRes.status, 502);
    assert.deepEqual(errRes.body, { error: "AI service failed" });
    assert.equal(JSON.stringify(errRes.body).includes("SENSITIVE_UPSTREAM_DETAIL"), false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
