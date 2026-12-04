/**
 * Starter monthly expense records (amounts in INR for one simulated month).
 * Frozen so read-only calculations never mutate the starter dataset.
 */
export const expenses = Object.freeze([
  Object.freeze({ id: 1, category: "food", amount: 450 }),
  Object.freeze({ id: 2, category: "travel", amount: 1200 }),
  Object.freeze({ id: 3, category: "shopping", amount: 2500 }),
  Object.freeze({ id: 4, category: "food", amount: 800 }),
  Object.freeze({ id: 5, category: "entertainment", amount: 1500 }),
  Object.freeze({ id: 6, category: "travel", amount: 600 }),
  Object.freeze({ id: 7, category: "food", amount: 950 }),
  Object.freeze({ id: 8, category: "shopping", amount: 3000 }),
  Object.freeze({ id: 9, category: "utilities", amount: 1800 }),
  Object.freeze({ id: 10, category: "entertainment", amount: 700 })
]);

export const monthlyBudget = 20000;

/**
 * Create an isolated mutable in-memory expense store cloned from starter data.
 * @param {readonly { id: number, category: string, amount: number }[]} [initialExpenses]
 * @param {number} [budget]
 * @returns {{ expenses: { id: number, category: string, amount: number }[], monthlyBudget: number }}
 */
export function createExpenseStore(initialExpenses = expenses, budget = monthlyBudget) {
  return {
    expenses: initialExpenses.map((item) => ({ ...item })),
    monthlyBudget: budget
  };
}
