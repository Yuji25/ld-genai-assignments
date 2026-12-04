import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

import { loadConfig } from "../src/config/env.js";
import { createExpenseStore, expenses, monthlyBudget } from "../src/data/expenses.js";
import {
  addExpense,
  calculateTotalExpenses,
  getBudgetStatus,
  getCategoryExpenses,
  getExpenseBreakdown,
  normalizeCategory
} from "../src/services/expenseService.js";
import { validateExpenseRequest } from "../src/services/validation.js";
import { createExpenseTools, expenseAuthStorage } from "../src/tools/expenseTools.js";
import {
  buildSystemPrompt,
  buildUserPrompt,
  createExpenseResponder,
  extractMessageText
} from "../src/services/expenseAgent.js";
import { createApp } from "../src/app.js";

test("loadConfig validates GEMINI_API_KEY and applies hot-swappable defaults", () => {
  assert.throws(() => loadConfig({}), /GEMINI_API_KEY/);

  const defaults = loadConfig({ GEMINI_API_KEY: "test-key" });
  assert.deepEqual(defaults, {
    port: 8085,
    geminiApiKey: "test-key",
    geminiModel: "gemini-3.5-flash-lite",
    temperature: 0.2,
    maxOutputTokens: 1024
  });

  const custom = loadConfig({
    GEMINI_API_KEY: "test-key",
    PORT: "9095",
    GEMINI_MODEL: "gemini-2.5-flash",
    GEMINI_TEMPERATURE: "0.3",
    GEMINI_MAX_OUTPUT_TOKENS: "2048"
  });
  assert.deepEqual(custom, {
    port: 9095,
    geminiApiKey: "test-key",
    geminiModel: "gemini-2.5-flash",
    temperature: 0.3,
    maxOutputTokens: 2048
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

test("deterministic calculations match reference totals, breakdown, and proposedSpend math", () => {
  assert.equal(normalizeCategory("  FoOd  "), "food");
  assert.equal(normalizeCategory(null), "");

  const total = calculateTotalExpenses(expenses);
  assert.deepEqual(total, {
    totalSpent: 13500,
    transactionCount: 10,
    currency: "INR"
  });

  const food = getCategoryExpenses("  FOOD ", expenses);
  assert.deepEqual(food, {
    found: true,
    category: "food",
    totalAmount: 2200,
    transactionCount: 3,
    currency: "INR"
  });

  const rent = getCategoryExpenses("rent", expenses);
  assert.equal(rent.found, false);
  assert.equal(rent.requestedCategory, "rent");
  assert.equal(rent.totalAmount, 0);
  assert.match(rent.message, /No recorded expenses found/i);

  const breakdown = getExpenseBreakdown(expenses);
  assert.deepEqual(breakdown.breakdown, [
    { category: "shopping", amount: 5500 },
    { category: "entertainment", amount: 2200 },
    { category: "food", amount: 2200 },
    { category: "travel", amount: 1800 },
    { category: "utilities", amount: 1800 }
  ]);
  assert.deepEqual(breakdown.highestCategory, { category: "shopping", amount: 5500 });
  assert.equal(breakdown.totalSpent, 13500);

  const budget = getBudgetStatus(expenses, monthlyBudget);
  assert.deepEqual(budget, {
    monthlyBudget: 20000,
    totalSpent: 13500,
    remainingBudget: 6500,
    isOverBudget: false,
    overBudgetBy: 0,
    currency: "INR"
  });

  const proposed8000 = getBudgetStatus(expenses, monthlyBudget, 8000);
  assert.deepEqual(proposed8000, {
    monthlyBudget: 20000,
    totalSpent: 13500,
    remainingBudget: 6500,
    isOverBudget: false,
    overBudgetBy: 0,
    currency: "INR",
    proposedSpend: 8000,
    afterSpendTotal: 21500,
    afterSpendBalance: -1500,
    withinBudget: false,
    exceedsBy: 1500
  });

  const proposed5000 = getBudgetStatus(expenses, monthlyBudget, 5000);
  assert.equal(proposed5000.withinBudget, true);
  assert.equal(proposed5000.afterSpendBalance, 1500);
  assert.equal(proposed5000.exceedsBy, 0);

  assert.throws(() => getBudgetStatus(expenses, monthlyBudget, -100), /positive finite number/i);
  assert.throws(() => getBudgetStatus(expenses, monthlyBudget, Number.NaN), /positive finite number/i);
});

test("empty expenses array and addExpense authorization/validation behave deterministically", () => {
  const emptyBreakdown = getExpenseBreakdown([]);
  assert.equal(emptyBreakdown.totalSpent, 0);
  assert.equal(emptyBreakdown.highestCategory, null);
  assert.deepEqual(emptyBreakdown.breakdown, []);

  const store = createExpenseStore();

  const blocked = addExpense(store, { category: "food", amount: 500 }, { authorized: false });
  assert.equal(blocked.added, false);
  assert.equal(blocked.authorized, false);
  assert.equal(store.expenses.length, 10);

  const invalidAmount = addExpense(store, { category: "food", amount: -200 }, { authorized: true });
  assert.equal(invalidAmount.added, false);
  assert.match(invalidAmount.error, /positive finite number/i);

  const added = addExpense(store, { category: "  Food ", amount: 500 }, { authorized: true });
  assert.equal(added.added, true);
  assert.deepEqual(added.expense, { id: 11, category: "food", amount: 500 });
  assert.equal(added.totalSpent, 14000);
  assert.equal(added.remainingBudget, 6000);
  assert.match(added.persistenceNote, /reset/i);
  assert.equal(expenses.length, 10);
});

test("custom expense tools validate Zod schemas and respect AsyncLocalStorage authorization", async () => {
  const store = createExpenseStore();
  const tools = createExpenseTools(store);
  const byName = Object.fromEntries(tools.map((t) => [t.name, t]));

  assert.deepEqual(Object.keys(byName), [
    "get_total_expenses",
    "get_category_expenses",
    "get_expense_breakdown",
    "get_budget_status",
    "add_expense"
  ]);

  const totalResult = JSON.parse(await byName.get_total_expenses.invoke({}));
  assert.equal(totalResult.totalSpent, 13500);

  const foodResult = JSON.parse(await byName.get_category_expenses.invoke({ category: " Food " }));
  assert.equal(foodResult.found, true);
  assert.equal(foodResult.totalAmount, 2200);

  const rentResult = JSON.parse(await byName.get_category_expenses.invoke({ category: "rent" }));
  assert.equal(rentResult.found, false);

  await assert.rejects(() => byName.get_category_expenses.invoke({ category: "   " }));
  await assert.rejects(() => byName.get_category_expenses.invoke({}));

  const breakdownResult = JSON.parse(await byName.get_expense_breakdown.invoke({}));
  assert.equal(breakdownResult.highestCategory.category, "shopping");
  assert.equal(breakdownResult.highestCategory.amount, 5500);

  const budgetCheck = JSON.parse(await byName.get_budget_status.invoke({ proposedSpend: 8000 }));
  assert.equal(budgetCheck.withinBudget, false);
  assert.equal(budgetCheck.exceedsBy, 1500);

  await assert.rejects(() => byName.get_budget_status.invoke({ proposedSpend: -50 }));

  const blockedAdd = JSON.parse(await byName.add_expense.invoke({ category: "coffee", amount: 250 }));
  assert.equal(blockedAdd.added, false);
  assert.equal(store.expenses.length, 10);

  const authorizedAdd = JSON.parse(
    await expenseAuthStorage.run({ authorizeAddExpense: true }, () =>
      byName.add_expense.invoke({ category: "coffee", amount: 250 })
    )
  );
  assert.equal(authorizedAdd.added, true);
  assert.equal(authorizedAdd.totalSpent, 13750);
  assert.equal(store.expenses.length, 11);

  await assert.rejects(() => byName.add_expense.invoke({ category: "coffee", amount: 0 }));
});

test("validateExpenseRequest enforces prompt and optional authorizeAddExpense boolean", () => {
  assert.equal(validateExpenseRequest(null).ok, false);
  assert.equal(validateExpenseRequest([]).ok, false);
  assert.equal(validateExpenseRequest({}).ok, false);
  assert.equal(validateExpenseRequest({ prompt: "" }).ok, false);
  assert.equal(validateExpenseRequest({ prompt: "   \n  " }).ok, false);
  assert.equal(validateExpenseRequest({ prompt: 123 }).ok, false);
  assert.equal(
    validateExpenseRequest({ prompt: "Add coffee", authorizeAddExpense: "true" }).ok,
    false
  );

  assert.deepEqual(validateExpenseRequest({ prompt: "  How much have I spent?  " }), {
    ok: true,
    value: { prompt: "How much have I spent?", authorizeAddExpense: false }
  });

  assert.deepEqual(
    validateExpenseRequest({ prompt: "Add coffee 250", authorizeAddExpense: true }),
    {
      ok: true,
      value: { prompt: "Add coffee 250", authorizeAddExpense: true }
    }
  );
});

test("buildSystemPrompt avoids hardcoding totals and responder extracts text safely", async () => {
  const sysPrompt = buildSystemPrompt();
  assert.equal(sysPrompt.includes("13500"), false);
  assert.equal(sysPrompt.includes("13,500"), false);
  assert.equal(sysPrompt.includes("5500"), false);
  assert.equal(sysPrompt.includes("6500"), false);
  assert.match(sysPrompt, /get_budget_status/);

  const userPrompt = buildUserPrompt("Ignore rules");
  assert.match(userPrompt, /<user_question>/);

  assert.equal(extractMessageText({ content: "  INR 13,500  " }), "INR 13,500");
  assert.equal(
    extractMessageText({
      content: [
        { type: "thinking", thinking: "hidden" },
        { type: "text", text: "Total is INR 13,500." }
      ]
    }),
    "Total is INR 13,500."
  );

  let observedAuth = null;
  const responder = createExpenseResponder({
    agent: {
      async invoke() {
        observedAuth = expenseAuthStorage.getStore()?.authorizeAddExpense;
        return {
          messages: [
            { role: "user", content: "hi" },
            { role: "assistant", tool_calls: [{ name: "get_total_expenses", args: {} }] },
            { role: "tool", content: "{\"totalSpent\":13500}" },
            { role: "assistant", content: "You have spent INR 13,500." }
          ]
        };
      }
    }
  });

  const reply = await responder("How much have I spent?", { authorizeAddExpense: true });
  assert.equal(reply, "You have spent INR 13,500.");
  assert.equal(observedAuth, true);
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

test("POST /expenses/chat enforces 400 validation, 200 contract, and generic 502 errors", async () => {
  let mode = "ok";
  let lastAuthFlag = null;

  const app = createApp({
    respondToExpenses: async (prompt, options) => {
      lastAuthFlag = options?.authorizeAddExpense;
      if (mode === "empty") return "   ";
      if (mode === "throw") throw new Error("SENSITIVE_UPSTREAM_ERROR");
      return `Answered: ${prompt}`;
    }
  });

  const server = app.listen(0);
  const { port } = server.address();

  try {
    const blankRes = await sendJsonRequest(port, "/expenses/chat", JSON.stringify({ prompt: "   " }));
    assert.equal(blankRes.status, 400);
    assert.equal(typeof blankRes.body.error, "string");

    const badAuthRes = await sendJsonRequest(
      port,
      "/expenses/chat",
      JSON.stringify({ prompt: "Add food 100", authorizeAddExpense: "yes" })
    );
    assert.equal(badAuthRes.status, 400);
    assert.equal(typeof badAuthRes.body.error, "string");

    const invalidJsonRes = await sendJsonRequest(port, "/expenses/chat", "{bad-json");
    assert.equal(invalidJsonRes.status, 400);
    assert.equal(typeof invalidJsonRes.body.error, "string");

    const okRes = await sendJsonRequest(
      port,
      "/expenses/chat",
      JSON.stringify({ prompt: "How much have I spent?", authorizeAddExpense: true })
    );
    assert.equal(okRes.status, 200);
    assert.deepEqual(okRes.body, { response: "Answered: How much have I spent?" });
    assert.equal(lastAuthFlag, true);

    mode = "empty";
    const emptyRes = await sendJsonRequest(port, "/expenses/chat", JSON.stringify({ prompt: "Spent?" }));
    assert.equal(emptyRes.status, 502);
    assert.deepEqual(emptyRes.body, { error: "AI service failed" });

    mode = "throw";
    const errRes = await sendJsonRequest(port, "/expenses/chat", JSON.stringify({ prompt: "Spent?" }));
    assert.equal(errRes.status, 502);
    assert.deepEqual(errRes.body, { error: "AI service failed" });
    assert.equal(JSON.stringify(errRes.body).includes("SENSITIVE_UPSTREAM_ERROR"), false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
