import { expenses as defaultExpenses, monthlyBudget as defaultMonthlyBudget } from "../data/expenses.js";

const CURRENCY = "INR";

/**
 * Normalize an expense category string by trimming, collapsing whitespace, and lowercasing.
 * @param {unknown} category
 * @returns {string}
 */
export function normalizeCategory(category) {
  if (typeof category !== "string") {
    return "";
  }
  return category.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * List sorted unique normalized categories present in an expense array.
 * @param {readonly { category: string }[]} [expenseList]
 * @returns {string[]}
 */
export function getAvailableCategories(expenseList = defaultExpenses) {
  const unique = new Set();
  for (const item of expenseList) {
    const normalized = normalizeCategory(item?.category);
    if (normalized) {
      unique.add(normalized);
    }
  }
  return [...unique].sort();
}

/**
 * Calculate total expenditure across all expense records in pure JavaScript.
 * @param {readonly { amount: number }[]} [expenseList]
 * @returns {{ totalSpent: number, transactionCount: number, currency: string }}
 */
export function calculateTotalExpenses(expenseList = defaultExpenses) {
  const totalSpent = expenseList.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  return {
    totalSpent,
    transactionCount: expenseList.length,
    currency: CURRENCY
  };
}

/**
 * Calculate expenditure for a single category, or return a structured not-found result.
 * @param {string} category
 * @param {readonly { category: string, amount: number }[]} [expenseList]
 */
export function getCategoryExpenses(category, expenseList = defaultExpenses) {
  const normalized = normalizeCategory(category);
  const availableCategories = getAvailableCategories(expenseList);

  if (!normalized) {
    return {
      found: false,
      requestedCategory: "",
      totalAmount: 0,
      availableCategories,
      currency: CURRENCY,
      message: "Category must be a non-empty string."
    };
  }

  const matches = expenseList.filter((item) => normalizeCategory(item.category) === normalized);
  if (matches.length === 0) {
    return {
      found: false,
      requestedCategory: category.trim(),
      totalAmount: 0,
      availableCategories,
      currency: CURRENCY,
      message: `No recorded expenses found for category "${category.trim()}".`
    };
  }

  const totalAmount = matches.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  return {
    found: true,
    category: normalized,
    totalAmount,
    transactionCount: matches.length,
    currency: CURRENCY
  };
}

/**
 * Group expenditure amounts by category (accumulating amounts, not counts) and identify the highest category.
 * @param {readonly { category: string, amount: number }[]} [expenseList]
 */
export function getExpenseBreakdown(expenseList = defaultExpenses) {
  const totalsMap = new Map();

  for (const item of expenseList) {
    const category = normalizeCategory(item.category);
    if (!category) {
      continue;
    }
    const previous = totalsMap.get(category) ?? 0;
    totalsMap.set(category, previous + Number(item.amount || 0));
  }

  const breakdown = [...totalsMap.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category));

  const totalSpent = breakdown.reduce((sum, entry) => sum + entry.amount, 0);
  const highestAmount = breakdown.length > 0 ? breakdown[0].amount : 0;
  const highestCategories = breakdown.filter((entry) => entry.amount === highestAmount);

  return {
    breakdown,
    highestCategory: breakdown[0] ?? null,
    highestCategories,
    totalSpent,
    currency: CURRENCY
  };
}

/**
 * Compute deterministic budget status and optional proposed-spend impact in pure JavaScript.
 * @param {readonly { amount: number }[]} [expenseList]
 * @param {number} [budget]
 * @param {number} [proposedSpend]
 */
export function getBudgetStatus(
  expenseList = defaultExpenses,
  budget = defaultMonthlyBudget,
  proposedSpend = undefined
) {
  const { totalSpent } = calculateTotalExpenses(expenseList);
  const remainingBudget = budget - totalSpent;
  const isOverBudget = totalSpent > budget;
  const overBudgetBy = Math.max(0, totalSpent - budget);

  const baseStatus = {
    monthlyBudget: budget,
    totalSpent,
    remainingBudget,
    isOverBudget,
    overBudgetBy,
    currency: CURRENCY
  };

  if (proposedSpend === undefined) {
    return baseStatus;
  }

  if (typeof proposedSpend !== "number" || !Number.isFinite(proposedSpend) || proposedSpend <= 0) {
    throw new Error("proposedSpend must be a positive finite number.");
  }

  const afterSpendTotal = totalSpent + proposedSpend;
  const afterSpendBalance = remainingBudget - proposedSpend;
  const withinBudget = remainingBudget >= proposedSpend;
  const exceedsBy = Math.max(0, proposedSpend - remainingBudget);

  return {
    ...baseStatus,
    proposedSpend,
    afterSpendTotal,
    afterSpendBalance,
    withinBudget,
    exceedsBy
  };
}

/**
 * Bonus: Add a new expense to an in-memory store only when explicit backend authorization is present.
 * @param {{ expenses: { id: number, category: string, amount: number }[], monthlyBudget: number }} store
 * @param {{ category: string, amount: number }} input
 * @param {{ authorized?: boolean }} [options]
 */
export function addExpense(store, { category, amount }, { authorized = false } = {}) {
  if (authorized !== true) {
    return {
      added: false,
      authorized: false,
      error: "Explicit user authorization (authorizeAddExpense: true) is required before adding an expense."
    };
  }

  const normalizedCategory = normalizeCategory(category);
  if (!normalizedCategory) {
    return {
      added: false,
      authorized: true,
      error: "Category must be a non-empty string."
    };
  }

  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return {
      added: false,
      authorized: true,
      error: "Amount must be a positive finite number."
    };
  }

  const nextId =
    store.expenses.reduce((maxId, item) => (item.id > maxId ? item.id : maxId), 0) + 1;
  const newExpense = {
    id: nextId,
    category: normalizedCategory,
    amount
  };

  store.expenses.push(newExpense);
  const budgetStatus = getBudgetStatus(store.expenses, store.monthlyBudget);

  return {
    added: true,
    authorized: true,
    expense: newExpense,
    totalSpent: budgetStatus.totalSpent,
    remainingBudget: budgetStatus.remainingBudget,
    monthlyBudget: budgetStatus.monthlyBudget,
    currency: CURRENCY,
    persistenceNote: "Stored in memory only; changes reset when the server restarts."
  };
}
