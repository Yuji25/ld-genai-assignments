# Assignment 03 — AI Career Research Assistant

A REST API built with Express and a LangChain ReAct agent (`createAgent`, `ChatGoogle` from `@langchain/google`, and `TavilySearch` from `@langchain/tavily`) that researches live job market requirements, compares them against a candidate's existing skills, and generates a structured learning roadmap grounded in retrieved sources.

---

## Project Structure

```text
03-career-research/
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
│   └── services/
│       ├── careerService.js
│       └── validation.js
└── tests/
    └── career.test.js
```

---

## Setup

1. Install dependencies:
   ```powershell
   npm install
   ```

2. Create a local `.env` file from `.env.example` and add your Gemini and Tavily API keys:
   ```powershell
   Copy-Item .env.example .env
   ```

3. Configure environment variables in `.env` (hot-swappable without code edits):

   | Variable | Required | Default | Description |
   | --- | --- | --- | --- |
   | `PORT` | No | `8083` | HTTP port for Express server |
   | `GEMINI_API_KEY` | Yes | — | Google Gemini API key (validated at startup) |
   | `TAVILY_API_KEY` | Yes | — | Tavily Search API key (validated at startup) |
   | `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Model ID passed to `ChatGoogle` |
   | `GEMINI_TEMPERATURE` | No | `0.2` | Sampling temperature (`0`–`2`) |
   | `GEMINI_MAX_OUTPUT_TOKENS` | No | `2048` | Max tokens (`1`–`8192`) |
   | `TAVILY_MAX_RESULTS` | No | `5` | Max search results per Tavily query (`1`–`20`) |
   | `TAVILY_TOPIC` | No | `general` | Tavily search topic (`general`, `news`, `finance`) |
   | `TAVILY_SEARCH_DEPTH` | No | `basic` | Tavily search depth (`basic`, `advanced`) |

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

### `POST /career/analyze`

Researches current market requirements for the target role and location via `TavilySearch`, evaluates the candidate's current skills, and returns a practical roadmap.

#### Request Body (`application/json`)

| Field | Type | Required | Rules |
| --- | --- | --- | --- |
| `targetRole` | `string` | Yes | Non-empty, non-whitespace string |
| `currentSkills` | `string[]` | Yes | Array of non-empty strings (`[]` is valid for beginners) |
| `experienceLevel` | `string` | Yes | Non-empty, non-whitespace string |
| `location` | `string` | Yes | Non-empty, non-whitespace string |
| `weeksAvailable` | `number` | No | Optional bonus integer (`1`–`52`, defaults to `4`) |

#### Responses

- **200 OK**
  ```json
  {
    "response": "1. Current Market Requirements\n...\n2. Existing Strengths\n...\n3. Skill Gaps and Priorities\n...\n4. Learning Roadmap\n...\n5. Project Recommendations\n...\n6. Source URLs\n..."
  }
  ```
- **400 Bad Request** (validation failure before calling the agent)
  ```json
  {
    "error": "targetRole is required and must be a non-empty string."
  }
  ```
- **502 Bad Gateway** (upstream model/agent failure or empty output)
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
  targetRole = "Backend Developer"
  currentSkills = @("JavaScript", "Node.js", "Express", "MongoDB")
  experienceLevel = "Fresher"
  location = "India"
  weeksAvailable = 4
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:8083/career/analyze" `
  -Method Post `
  -ContentType "application/json" `
  -Body $body
```

### `curl.exe`

```powershell
curl.exe -X POST http://localhost:8083/career/analyze `
  -H "Content-Type: application/json" `
  -d "{\"targetRole\":\"Backend Developer\",\"currentSkills\":[\"JavaScript\",\"Node.js\",\"Express\",\"MongoDB\"],\"experienceLevel\":\"Fresher\",\"location\":\"India\"}"
```

### Postman / Thunder Client

- **Method:** `POST`
- **URL:** `http://localhost:8083/career/analyze`
- **Headers:** `Content-Type: application/json`
- **Body (raw JSON):**
  ```json
  {
    "targetRole": "Backend Developer",
    "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"],
    "experienceLevel": "Fresher",
    "location": "India",
    "weeksAvailable": 4
  }
  ```

---

## Verification

```powershell
# Unit & HTTP contract tests (mocked agent/tools, zero API quota used)
npm test

# Live acceptance tests (paced for free-tier RPM limits; requires running server + valid .env)
npm run verify:live
```

---

## Acceptance Test Screenshots

### 1. Frontend Role + React Skills (`200 OK`)
![Frontend Role + React Skills](screenshots/01-frontend-react.png)

### 2. Backend Role + Node.js Skills (`200 OK`)
![Backend Role + Node.js Skills](screenshots/02-backend-node.png)

### 3. AI Engineer + Empty Skills `[]` (`200 OK`)
![AI Engineer Beginner](screenshots/03-ai-engineer-beginner.png)

### 4. Different Target Location — Berlin, Germany (`200 OK`)
![Different Location Berlin](screenshots/04-different-location-berlin.png)

### 5. Missing `targetRole` (`400 Bad Request`)
![Missing targetRole 400](screenshots/05-missing-target-role-400.png)

### 6. Invalid `currentSkills` (`400 Bad Request`)
![Invalid currentSkills 400](screenshots/06-invalid-skills-400.png)

### 7. Bonus: Custom `weeksAvailable` (`200 OK`)
![Bonus weeksAvailable](screenshots/07-bonus-weeks-available.png)

### 8. Terminal Tool Execution Logs
![Terminal Tool Logs](screenshots/08-terminal-tool-logs.png)
