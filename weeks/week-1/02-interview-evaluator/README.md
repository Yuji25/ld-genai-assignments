# Assignment 02 — AI Interview Feedback System

A REST API built with Express and LangChain (`ChatGoogle` from `@langchain/google` using `llm.invoke()`) that evaluates technical interview answers and returns structured feedback: Score (0–10), Verdict, Strengths, Missing concepts, Improved answer, and one Follow-up question.

---

## Project Structure

```text
02-interview-evaluator/
├── .env.example
├── .gitignore
├── package.json
├── server.js
├── README.md
├── scripts/
│   └── verify-acceptance.js
├── src/
│   ├── app.js
│   ├── config/
│   │   └── env.js
│   ├── data/
│   │   └── rubric.js
│   └── services/
│       ├── interviewService.js
│       └── validation.js
└── tests/
    └── interview.test.js
```

---

## Setup

1. Install dependencies:
   ```powershell
   npm install
   ```

2. Create a local `.env` file from `.env.example` and add your Gemini API key:
   ```powershell
   Copy-Item .env.example .env
   ```

3. Configure environment variables in `.env` (hot-swappable without code edits):

   | Variable | Required | Default | Description |
   | --- | --- | --- | --- |
   | `PORT` | No | `8082` | HTTP port for Express server |
   | `GEMINI_API_KEY` | Yes | — | Google Gemini API key (validated at startup) |
   | `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Model ID passed to `ChatGoogle` |
   | `GEMINI_TEMPERATURE` | No | `0.2` | Sampling temperature (`0`–`2`) |
   | `GEMINI_MAX_OUTPUT_TOKENS` | No | `1024` | Max tokens (`1`–`8192`) |

---

## Running the Server

```powershell
# Production start
npm start

# Development auto-reload
npm run dev
```

---

## API Reference

### `POST /interview/evaluate`

Evaluates a candidate's technical interview answer using a difficulty-calibrated rubric.

#### Request Body (`application/json`)

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `topic` | `string` | Yes | Non-empty, non-whitespace string |
| `difficulty` | `string` | Yes | One of: `beginner`, `easy`, `intermediate`, `medium`, `advanced`, `hard`, `junior`, `mid`, `senior` (case-insensitive) |
| `question` | `string` | Yes | Non-empty, non-whitespace string |
| `candidateAnswer` | `string` | Yes | Non-empty, non-whitespace string (treated strictly as untrusted data) |
| `referenceAnswer` | `string` | No | Optional bonus benchmark; when provided, must be non-empty |

#### Responses

- **200 OK**
  ```json
  {
    "response": "Score: 8/10\nVerdict: ...\nStrengths: ...\nMissing concepts: ...\nImproved answer: ...\nFollow-up: ..."
  }
  ```
- **400 Bad Request** (validation failure before calling the model)
  ```json
  {
    "error": "candidateAnswer is required and must be a non-empty string."
  }
  ```
- **502 Bad Gateway** (upstream model failure or empty output)
  ```json
  {
    "error": "AI service failed"
  }
  ```

---

## Testing Examples (Windows 11)

### PowerShell (`Invoke-RestMethod`)

```powershell
$body = @{
  topic = "JavaScript"
  difficulty = "beginner"
  question = "What is a closure in JavaScript?"
  candidateAnswer = "A closure is when a function is inside another function."
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:8082/interview/evaluate" `
  -Method Post `
  -ContentType "application/json" `
  -Body $body
```

### `curl.exe`

```powershell
curl.exe -X POST http://localhost:8082/interview/evaluate `
  -H "Content-Type: application/json" `
  -d "{\"topic\":\"JavaScript\",\"difficulty\":\"beginner\",\"question\":\"What is a closure in JavaScript?\",\"candidateAnswer\":\"A closure is a function that retains access to its outer lexical scope even after the outer function returns.\",\"referenceAnswer\":\"A closure is the combination of a function and the lexical environment within which that function was declared.\"}"
```

### Postman

- **Method:** `POST`
- **URL:** `http://localhost:8082/interview/evaluate`
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**
  ```json
  {
    "topic": "JavaScript",
    "difficulty": "beginner",
    "question": "What is a closure in JavaScript?",
    "candidateAnswer": "A closure is when a function is inside another function."
  }
  ```

---

## Verification

```powershell
# Unit & HTTP contract tests (mocked model, zero API quota used)
npm test

# Live acceptance tests (paced for free-tier RPM limits; requires running server + valid .env)
npm run verify:live
```

---

## Acceptance Test Screenshots

### 1. Correct Answer (`200 OK`)
![Correct Answer](screenshots/01-correct-answer.png)

### 2. Partial Answer (`200 OK`)
![Partial Answer](screenshots/02-partial-answer.png)

### 3. Incorrect Answer (`200 OK`)
![Incorrect Answer](screenshots/03-incorrect-answer.png)

### 4. Irrelevant Answer (`200 OK`)
![Irrelevant Answer](screenshots/04-irrelevant-answer.png)

### 5. Empty / Whitespace Answer (`400 Bad Request`)
![Empty Answer 400](screenshots/05-empty-answer-400.png)

### 6. Invalid Difficulty (`400 Bad Request`)
![Invalid Difficulty 400](screenshots/06-invalid-difficulty-400.png)

### 7. Prompt Injection (`200 OK`)
![Prompt Injection](screenshots/07-prompt-injection.png)

### 8. Bonus: With `referenceAnswer` (`200 OK`)
![Bonus Reference Answer](screenshots/08-bonus-reference-answer.png)

