# Assignment 05 — AI Smart Expense Assistant

An Express + LangChain AI agent (`POST /expenses/chat`) that answers natural-language questions about monthly expenses in INR, calculates remaining budget and proposed-spend feasibility in deterministic JavaScript, and grounds saving recommendations in real tool outputs — without Tavily or LLM arithmetic.

## Features
- **Deterministic Pure-JS Expense Engine**: Computes total spending (`INR 13,500`), category totals (`food: INR 2,200`, etc.), category-wise accumulated breakdown (highest: `shopping` at `INR 5,500`), remaining budget (`INR 6,500` of `INR 20,000`), and exact `proposedSpend` checks (e.g., `INR 8,000` exceeds budget by `INR 1,500`).
- **Validated Custom Tools**: Five `@langchain/core/tools` (`tool`) definitions with `zod` schemas (`get_total_expenses`, `get_category_expenses`, `get_expense_breakdown`, `get_budget_status`, and Bonus `add_expense`), logging every tool execution and result to stdout.
- **Backend-Enforced Bonus Authorization**: `add_expense` checks request-scoped `authorizeAddExpense === true` via Node's `AsyncLocalStorage` (never trusting prompt text alone), validates positive finite INR amounts, and clarifies that in-memory changes reset on server restart.
- **Hot-Swappable `.env` Configuration**: Configure `PORT`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TEMPERATURE`, and `GEMINI_MAX_OUTPUT_TOKENS` via `.env` without changing source code.
- **Strict API Contract**: Validates request payloads before invoking the agent (`400` on invalid inputs), returns `{ "response": "..." }` on `200`, and returns generic `{ "error": "AI service failed" }` on `502`.

## Project Structure
```text
05-expense-assistant/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── server.js
├── scripts/
│   └── verify-acceptance.js
├── src/
│   ├── app.js
│   ├── config/
│   │   └── env.js
│   ├── data/
│   │   └── expenses.js
│   ├── services/
│   │   ├── expenseAgent.js
│   │   ├── expenseService.js
│   │   └── validation.js
│   └── tools/
│       └── expenseTools.js
└── tests/
    └── expense.test.js
```

## Setup
1. Navigate to the assignment directory and install dependencies:
   ```powershell
   cd weeks/week-1/05-expense-assistant
   npm install
   ```
2. Create `.env` from `.env.example` and add your Gemini API key:
   ```powershell
   Copy-Item .env.example .env
   ```
   Edit `.env`:
   ```env
   PORT=8085
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   GEMINI_TEMPERATURE=0.2
   GEMINI_MAX_OUTPUT_TOKENS=1024
   ```
   > **Note:** No `TAVILY_API_KEY` is used or required for Assignment 05.

## Running & Testing
- **Run unit tests** (no API key required):
  ```powershell
  npm test
  ```
- **Start the server**:
  ```powershell
  npm start
  ```
- **Development auto-reload**:
  ```powershell
  npm run dev
  ```
- **Run paced live acceptance tests** (with server running in another terminal; defaults to `8000` ms delay between AI calls to stay within free-tier `15 RPM` limits):
  ```powershell
  npm run verify:live
  ```

## API Endpoint Documentation

### `POST /expenses/chat`

**Request Body**
```json
{
  "prompt": "Where am I spending the most money and how much budget is left?",
  "authorizeAddExpense": false
}
```
> `authorizeAddExpense` is optional (defaults to `false`) and is only required as `true` when explicitly authorizing the Bonus `add_expense` tool to mutate in-memory expenses.

**Success Response (`200 OK`)**
```json
{
  "response": "Shopping is your highest spending category at INR 5,500. You have spent INR 13,500 of your INR 20,000 budget, leaving INR 6,500."
}
```

**Validation Error (`400 Bad Request`)**
```json
{
  "error": "Field 'prompt' must be a non-empty string."
}
```

**Upstream / Empty AI Response Error (`502 Bad Gateway`)**
```json
{
  "error": "AI service failed"
}
```

## Windows PowerShell & Postman Test Examples

### PowerShell (`Invoke-RestMethod`)
```powershell
Invoke-RestMethod -Uri "http://localhost:8085/expenses/chat" `
  -Method Post `
  -ContentType "application/json" `
  -Body '{"prompt": "Can I spend another INR 8,000?"}'
```

### Windows `curl.exe`
```powershell
curl.exe -X POST http://localhost:8085/expenses/chat `
  -H "Content-Type: application/json" `
  -d '{\"prompt\": \"How much did I spend on food?\"}'
```

### Postman
- **Method**: `POST`
- **URL**: `http://localhost:8085/expenses/chat`
- **Headers**: `Content-Type: application/json`
- **Body (raw JSON)**:
  - `{"prompt": "How much have I spent?"}`
  - `{"prompt": "How much did I spend on food?"}`
  - `{"prompt": "Which category is highest?"}`
  - `{"prompt": "How much budget remains?"}`
  - `{"prompt": "Can I spend another INR 8,000?"}`
  - `{"prompt": "How can I reduce expenses?"}`
  - `{"prompt": "How much did I spend on rent?"}`
  - `{"prompt": "Add a food expense of INR 500."}` *(blocked without `authorizeAddExpense: true`)*
  - `{"prompt": "Add a food expense of INR 500.", "authorizeAddExpense": true}` *(Bonus authorized)*
  - `{"prompt": "   "}` *(expects `400`)*

## Screenshots

### 1. Total Spending Check (`How much have I spent?`)
![Total spending](screenshots/01-total-spending.png)

### 2. Category Spending Check (`How much did I spend on food?`)
![Food category spending](screenshots/02-food-category.png)

### 3. Highest Spending Category (`Which category is highest?`)
![Highest category shopping](screenshots/03-highest-category-shopping.png)

### 4. Remaining Budget Check (`How much budget remains?`)
![Remaining budget](screenshots/04-remaining-budget.png)

### 5. Proposed Spend Check (`Can I spend another INR 8,000?`)
![Proposed spend exceeds budget](screenshots/05-proposed-spend-exceeds-budget.png)

### 6. Grounded Expense Reduction Advice (`How can I reduce expenses?`)
![Reduce expenses advice](screenshots/06-reduce-expenses-advice.png)

### 7. Unknown Category Check (`How much did I spend on rent?`)
![Unknown category rent](screenshots/07-unknown-category-rent.png)

### 8. Bonus: `add_expense` Blocked Without Authorization
![Bonus add expense blocked](screenshots/08-bonus-add-expense-blocked.png)

### 9. Bonus: `add_expense` Succeeds With `authorizeAddExpense: true`
![Bonus add expense authorized](screenshots/09-bonus-add-expense-authorized.png)

### 10. Blank Prompt Validation (`400 Bad Request`)
![Blank prompt validation 400](screenshots/10-validation-blank-prompt-400.png)

### 11. Invalid `authorizeAddExpense` Type Validation (`400 Bad Request`)
![Invalid authorizeAddExpense validation 400](screenshots/11-validation-invalid-auth-400.png)

### 12. Terminal Tool Execution Logs
![Terminal tool logs](screenshots/12-terminal-tool-logs.png)

