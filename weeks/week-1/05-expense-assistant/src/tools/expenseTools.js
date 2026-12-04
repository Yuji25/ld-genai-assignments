import { AsyncLocalStorage } from "node:async_hooks";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createExpenseStore } from "../data/expenses.js";
import {
  addExpense,
  calculateTotalExpenses,
  getBudgetStatus,
  getCategoryExpenses,
  getExpenseBreakdown
} from "../services/expenseService.js";

/**
 * Request-scoped AsyncLocalStorage used to propagate backend authorization
 * (e.g., `req.body.authorizeAddExpense === true`) without creating per-request agents
 * or trusting prompt text for permissions.
 */
export const expenseAuthStorage = new AsyncLocalStorage();

/**
 * Create all custom LangChain tools for Assignment 05 backed by deterministic JS functions.
 * Every invocation logs tool name, sanitized inputs, and summary result to stdout.
 * @param {{ expenses: { id: number, category: string, amount: number }[], monthlyBudget: number }} [store]
 * @param {{ getAuthorized?: () => boolean }} [options]
 */
export function createExpenseTools(
  store = createExpenseStore(),
  { getAuthorized = () => expenseAuthStorage.getStore()?.authorizeAddExpense === true } = {}
) {
  const getTotalExpensesTool = tool(
    async () => {
      console.log("[Tool Execution] get_total_expenses called with:", JSON.stringify({}));
      const result = calculateTotalExpenses(store.expenses);
      console.log("[Tool Result] get_total_expenses:", JSON.stringify(result));
      return JSON.stringify(result);
    },
    {
      name: "get_total_expenses",
      description:
        "Calculate the total expenditure (in INR) across all recorded monthly expenses. Use when the user asks how much they have spent in total.",
      schema: z.object({})
    }
  );

  const getCategoryExpensesTool = tool(
    async ({ category }) => {
      console.log("[Tool Execution] get_category_expenses called with:", JSON.stringify({ category }));
      const result = getCategoryExpenses(category, store.expenses);
      console.log("[Tool Result] get_category_expenses:", JSON.stringify(result));
      return JSON.stringify(result);
    },
    {
      name: "get_category_expenses",
      description:
        "Calculate total spending (in INR) for a specific expense category (for example: food, travel, shopping, entertainment, utilities). Returns a structured not-found result if the category has no recorded expenses.",
      schema: z.object({
        category: z
          .string()
          .trim()
          .min(1, "Category must be a non-empty string.")
          .describe("The expense category to look up (e.g. food, travel, shopping, entertainment, utilities, rent).")
      })
    }
  );

  const getExpenseBreakdownTool = tool(
    async () => {
      console.log("[Tool Execution] get_expense_breakdown called with:", JSON.stringify({}));
      const result = getExpenseBreakdown(store.expenses);
      console.log("[Tool Result] get_expense_breakdown:", JSON.stringify(result));
      return JSON.stringify(result);
    },
    {
      name: "get_expense_breakdown",
      description:
        "Group all recorded expenses by category (summing INR amounts, sorted highest to lowest) and identify the highest spending category. Use when asked which category is highest, for a category breakdown, or for grounded advice on reducing expenses.",
      schema: z.object({})
    }
  );

  const getBudgetStatusTool = tool(
    async ({ proposedSpend }) => {
      const inputArgs = proposedSpend !== undefined ? { proposedSpend } : {};
      console.log("[Tool Execution] get_budget_status called with:", JSON.stringify(inputArgs));
      const result = getBudgetStatus(store.expenses, store.monthlyBudget, proposedSpend);
      console.log("[Tool Result] get_budget_status:", JSON.stringify(result));
      return JSON.stringify(result);
    },
    {
      name: "get_budget_status",
      description:
        "Get the monthly budget, total spent, and remaining budget in INR. Optionally pass proposedSpend (positive number in INR) to calculate deterministically whether a planned purchase fits within the remaining budget or exceeds it by an exact amount.",
      schema: z.object({
        proposedSpend: z
          .number()
          .positive("Proposed spend must be a positive number.")
          .finite()
          .optional()
          .describe("Optional proposed additional spend amount in INR to evaluate against remaining budget.")
      })
    }
  );

  const addExpenseTool = tool(
    async ({ category, amount }) => {
      console.log("[Tool Execution] add_expense called with:", JSON.stringify({ category, amount }));
      const authorized = getAuthorized() === true;
      const result = addExpense(store, { category, amount }, { authorized });
      console.log("[Tool Result] add_expense:", JSON.stringify(result));
      return JSON.stringify(result);
    },
    {
      name: "add_expense",
      description:
        "Bonus tool: Add a new expense record (category and positive INR amount) to the in-memory monthly expense list. Only succeeds when explicit backend user authorization (authorizeAddExpense: true) is enabled for the request; changes reset on server restart.",
      schema: z.object({
        category: z
          .string()
          .trim()
          .min(1, "Category must be a non-empty string.")
          .describe("The expense category for the new entry (e.g. food, travel, shopping)."),
        amount: z
          .number()
          .positive("Amount must be a positive number.")
          .finite()
          .describe("The positive expense amount in INR.")
      })
    }
  );

  return [
    getTotalExpensesTool,
    getCategoryExpensesTool,
    getExpenseBreakdownTool,
    getBudgetStatusTool,
    addExpenseTool
  ];
}
