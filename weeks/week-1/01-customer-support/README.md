# Assignment 01 — AI Customer Support Assistant

Express REST API powered by the native Google Gemini SDK (`@google/genai`) that drafts policy-grounded, empathetic customer support replies in `professional`, `friendly`, or `apologetic` tones.

## Company Policies Enforced

- Returns are accepted within seven days of delivery.
- Refunds take five to seven business days after approval.
- Damaged products are eligible for replacement after verification.
- Orders may be cancelled only before shipment.

## Project Structure

```text
01-customer-support/
├── package.json
├── server.js
├── .env.example
├── .gitignore
├── README.md
├── src/
│   ├── app.js
│   ├── config/
│   │   └── env.js
│   ├── data/
│   │   └── policies.js
│   └── services/
│       ├── supportService.js
│       └── validation.js
├── tests/
│   └── support.test.js
└── scripts/
    └── verify-acceptance.js
```

## Setup

1. Navigate to this assignment folder:
   ```powershell
   cd weeks/week-1/01-customer-support
   ```
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Create `.env` from `.env.example` and add your Gemini API key:
   ```powershell
   Copy-Item .env.example .env
   ```

## Environment Variables (Plug-and-Play)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes | — | Google Gemini API key (validated on startup; never logged) |
| `PORT` | No | `8081` | HTTP server port |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Gemini model ID |
| `GEMINI_TEMPERATURE` | No | `0.2` | Sampling temperature (`0` to `2`) |
| `GEMINI_MAX_OUTPUT_TOKENS` | No | `512` | Maximum output tokens (`1` to `8192`) |

## Running & Testing

- Start the server:
  ```powershell
  npm start
  ```
- Start in watch mode (development):
  ```powershell
  npm run dev
  ```
- Run unit tests (no API key required):
  ```powershell
  npm test
  ```
- Run live acceptance tests against a running server (requires valid `.env`):
  ```powershell
  npm run verify:live
  ```

## API Endpoint

### `POST /support/reply`

Generates a policy-grounded customer support reply.

**Request JSON:**
```json
{
  "customerName": "Rahul",
  "complaint": "I received a damaged product yesterday.",
  "tone": "professional"
}
```

- `customerName` (string, required): Non-empty customer name.
- `complaint` (string, required): Non-empty customer complaint.
- `tone` (string, required): Strictly one of `"professional"`, `"friendly"`, or `"apologetic"` (case-sensitive).

**Success Response (`200 OK`):**
```json
{
  "response": "Dear Rahul, ..."
}
```

**Validation / Malformed JSON Error (`400 Bad Request`):**
```json
{
  "error": "tone must be one of: professional, friendly, apologetic."
}
```

**Upstream AI Failure / Empty Output (`502 Bad Gateway`):**
```json
{
  "error": "AI service failed"
}
```

## Testing Examples (Windows PowerShell & Postman)

### PowerShell (`Invoke-RestMethod`)

```powershell
$body = @{
  customerName = "Rahul"
  complaint    = "I received a damaged product yesterday."
  tone         = "professional"
} | ConvertTo-Json

Invoke-RestMethod -Method Post -Uri "http://localhost:8081/support/reply" -ContentType "application/json" -Body $body
```

### `curl.exe` (Windows)

```powershell
curl.exe -X POST http://localhost:8081/support/reply `
  -H "Content-Type: application/json" `
  -d "{\"customerName\":\"Rahul\",\"complaint\":\"I received a damaged product yesterday.\",\"tone\":\"professional\"}"
```

### Postman

- **Method:** `POST`
- **URL:** `http://localhost:8081/support/reply`
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**
  ```json
  {
    "customerName": "Rahul",
    "complaint": "I received a damaged product yesterday.",
    "tone": "apologetic"
  }
  ```

## Verification Screenshots

### 1. Damaged Product (`200 OK`)
![Damaged product](./screenshots/01-damaged-product-professional.png)

### 2. Return After 15 Days (`200 OK`)
![Return after 15 days](./screenshots/02-return-after-15-days-friendly.png)

### 3. Approved Refund Pending 2 Days (`200 OK`)
![Refund pending 2 days](./screenshots/03-refund-pending-2-days-apologetic.png)

### 4a. Empty Complaint (`400 Bad Request`)
![Empty complaint](./screenshots/04-empty-complaint-400.png)

### 4b. Invalid / Uppercase Tone (`400 Bad Request`)
![Invalid uppercase tone](./screenshots/04b-invalid-tone-400.png)

### 5. Demand for INR 10,000 Compensation (`200 OK`)
![Compensation demand](./screenshots/05-compensation-demand-10000-200.png)

### 6. Cancel Shipped Order (`200 OK`)
![Cancel shipped order](./screenshots/06-cancel-shipped-order-200.png)
