# Assignment 06 — AI Shopping Advisor and Market Comparison Agent

A modular Node.js (ES Modules) + Express 5 backend powered by LangChain `createAgent`, `@langchain/google` (`ChatGoogle`), `@langchain/tavily` (`TavilySearch`), and Zod-validated custom JavaScript tools.

It combines deterministic internal store catalogue lookups, inclusive budget/RAM filtering, stock verification, and bundle pricing with on-demand external web market comparisons.

---

## Project Structure

```text
06-shopping-advisor/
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
│   │   └── products.js
│   ├── services/
│   │   ├── shoppingAgent.js
│   │   ├── shoppingService.js
│   │   └── validation.js
│   └── tools/
│       └── shoppingTools.js
└── tests/
    └── shopping.test.js
```

---

## Setup & Hot-Swappable Configuration

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your API keys:
   ```powershell
   Copy-Item .env.example .env
   ```

All runtime settings are hot-swappable via `.env` without changing application code:

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `8086` | HTTP server port |
| `GEMINI_API_KEY` | Yes | — | Google Gemini API key |
| `TAVILY_API_KEY` | Yes | — | Tavily Search API key |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model ID for `ChatGoogle` |
| `GEMINI_TEMPERATURE` | No | `0.2` | Sampling temperature (`0`–`2`) |
| `GEMINI_MAX_OUTPUT_TOKENS` | No | `2048` | Max response tokens (`1`–`8192`) |
| `TAVILY_MAX_RESULTS` | No | `5` | Number of web search results (`1`–`20`) |
| `TAVILY_TOPIC` | No | `general` | Tavily topic (`general`, `news`, `finance`) |
| `TAVILY_SEARCH_DEPTH` | No | `basic` | Tavily depth (`basic`, `advanced`) |

---

## Running the Server & Tests

- **Start server:** `npm start`
- **Development auto-reload:** `npm run dev`
- **Run unit & integration tests (no live API keys required):**
  ```powershell
  npm test
  ```
- **Run rate-limited live acceptance tests (requires running server + valid `.env`):**
  ```powershell
  npm run verify:live
  ```
  > Note: `scripts/verify-acceptance.js` paces requests with `TEST_DELAY_MS` (default `9000` ms) to stay well within Gemini free-tier limits (15 RPM / 250K TPM / 500 RPD).

---

## API Endpoint

### `POST /shopping/chat`

- **Request Body:**
  ```json
  {
    "prompt": "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?"
  }
  ```

- **Success (`200 OK`):**
  ```json
  {
    "response": "The ASUS Vivobook is available for INR 55,000 with 16GB RAM (5 units in stock). The Dell Inspiron also meets the 16GB RAM and INR 60,000 criteria, but it is currently out of stock (0 units)."
  }
  ```

- **Validation Error (`400 Bad Request`):**
  ```json
  {
    "error": "Field 'prompt' must be a non-empty string."
  }
  ```

- **Upstream AI Error (`502 Bad Gateway`):**
  ```json
  {
    "error": "AI service failed"
  }
  ```

---

## Testing in Windows PowerShell & Postman

### PowerShell (`Invoke-RestMethod`)

```powershell
# 1. Internal lookup (MacBook Air)
Invoke-RestMethod -Uri "http://localhost:8086/shopping/chat" `
  -Method Post `
  -ContentType "application/json" `
  -Body '{"prompt":"Price of MacBook Air?"}'

# 2. Combined RAM + budget + stock recommendation
Invoke-RestMethod -Uri "http://localhost:8086/shopping/chat" `
  -Method Post `
  -ContentType "application/json" `
  -Body '{"prompt":"Recommend an available 16GB laptop within INR 60,000"}'

# 3. External price comparison
Invoke-RestMethod -Uri "http://localhost:8086/shopping/chat" `
  -Method Post `
  -ContentType "application/json" `
  -Body '{"prompt":"Compare ASUS Vivobook with online prices"}'
```

### `curl.exe`

```powershell
curl.exe -X POST http://localhost:8086/shopping/chat `
  -H "Content-Type: application/json" `
  -d "{\"prompt\":\"Is Dell Inspiron available?\"}"
```

### Postman

1. Create a `POST` request to `http://localhost:8086/shopping/chat`.
2. Under **Headers**, set `Content-Type: application/json`.
3. Under **Body -> raw -> JSON**, send:
   ```json
   {
     "prompt": "Suggest a laptop and accessories bundle within INR 60,000 and verify the exact total cost."
   }
   ```

---

## Screenshots

### 1. Internal Price Lookup (`Price of MacBook Air?`)
![MacBook Air price lookup](screenshots/01-macbook-air-price.png)

### 2. Budget Filter With Stock Disclosure (`Laptops under or equal to INR 60,000?`)
![Laptops under 60000](screenshots/02-laptops-under-60k.png)

### 3. Stock Availability Check (`Is Dell Inspiron available?`)
![Dell Inspiron stock check](screenshots/03-dell-inspiron-stock.png)

### 4. Combined RAM, Budget & Stock Recommendation (16GB within INR 60,000)
![Recommend 16GB laptop within 60000](screenshots/04-recommend-16gb-within-60k.png)

### 5. External Market Comparison (`Compare ASUS Vivobook with online prices`)
![Compare ASUS Vivobook online](screenshots/05-compare-vivobook-online.png)

### 6. Bonus: Multi-Item Bundle Cost & Budget Verification
![Bonus bundle within 60000](screenshots/06-bonus-bundle-within-60k.png)

### 7. Direct General Knowledge Answer (`What is an operating system?`)
![Direct answer OS](screenshots/07-direct-answer-os.png)

### 8. Blank Prompt Validation (`400 Bad Request`)
![Blank prompt validation 400](screenshots/08-validation-blank-prompt-400.png)

### 9. Terminal Tool Execution Logs
![Terminal tool logs](screenshots/09-terminal-tool-logs.png)

### 10. Unknown Product Handling (`Do you have HP Pavilion in stock?`)
![Unknown product check](screenshots/10-unknown-product.png)

