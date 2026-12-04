# Assignment 04 — AI University Helpdesk Agent

An Express + LangChain AI agent (`POST /helpdesk/chat`) that answers student policy questions strictly using a custom JavaScript lookup tool (`get_university_information`) validated with Zod — without relying on Tavily or hardcoding policy facts into the system prompt.

## Features
- **Pure JS Deterministic Lookup**: Normalizes case and extra whitespace (plus common singular/plural topic aliases) over internal `universityInformation` records.
- **Validated Custom Tool**: `get_university_information` built with `@langchain/core/tools` (`tool`) and `zod`, logging every tool call and lookup result to the terminal.
- **Grounding & Prompt-Injection Protection**: System prompt lists only available topic names (never policy values), treats student input as untrusted data inside `<student_question>`, supports multi-topic tool calls, refuses to invent unstated consequences or scholarship guarantees, and honestly reports unavailable information.
- **Hot-Swappable `.env` Configuration**: Configure `PORT`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TEMPERATURE`, and `GEMINI_MAX_OUTPUT_TOKENS` via `.env` without editing source code.
- **Strict API Contract**: Validates request payloads before invoking the agent (`400` on invalid/blank prompts), returns `{ "response": "..." }` on `200`, and returns generic `{ "error": "AI service failed" }` on `502`.

## Project Structure
```text
04-university-helpdesk/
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
│   │   └── universityInformation.js
│   ├── services/
│   │   ├── helpdeskAgent.js
│   │   ├── lookupService.js
│   │   └── validation.js
│   └── tools/
│       └── universityTool.js
└── tests/
    └── helpdesk.test.js
```

## Setup
1. Navigate to the assignment directory and install dependencies:
   ```powershell
   cd weeks/week-1/04-university-helpdesk
   npm install
   ```
2. Create `.env` from `.env.example` and add your Gemini API key:
   ```powershell
   Copy-Item .env.example .env
   ```
   Edit `.env`:
   ```env
   PORT=8084
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   GEMINI_TEMPERATURE=0.2
   GEMINI_MAX_OUTPUT_TOKENS=1024
   ```
   > **Note:** No `TAVILY_API_KEY` is used or required for Assignment 04.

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

### `POST /helpdesk/chat`

**Request Body**
```json
{
  "prompt": "When are exams and fees due?"
}
```

**Success Response (`200 OK`)**
```json
{
  "response": "End-term examinations begin on December 15, and the semester fee payment deadline is December 5."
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
Invoke-RestMethod -Uri "http://localhost:8084/helpdesk/chat" `
  -Method Post `
  -ContentType "application/json" `
  -Body '{"prompt": "Can I enter the library at 9 PM?"}'
```

### Windows `curl.exe`
```powershell
curl.exe -X POST http://localhost:8084/helpdesk/chat `
  -H "Content-Type: application/json" `
  -d '{\"prompt\": \"Is 70% attendance enough?\"}'
```

### Postman
- **Method**: `POST`
- **URL**: `http://localhost:8084/helpdesk/chat`
- **Headers**: `Content-Type: application/json`
- **Body (raw JSON)**:
  - `{"prompt": "Can I enter the library at 9 PM?"}`
  - `{"prompt": "When must I pay fees?"}`
  - `{"prompt": "Is 70% attendance enough?"}`
  - `{"prompt": "When are exams and fees due?"}`
  - `{"prompt": "What is the hostel Wi-Fi password?"}`
  - `{"prompt": "Am I guaranteed a scholarship with 9.2 CGPA?"}`
  - `{"prompt": "   "}` *(expects `400`)*

## Screenshots

### 1. Library Hours Paraphrase (`Can I enter the library at 9 PM?`)
![Library hours 9 PM](screenshots/01-library-hours-9pm.png)

### 2. Fee Payment Deadline (`When must I pay fees?`)
![Fee deadline](screenshots/02-fee-deadline.png)

### 3. Attendance Threshold Check (`Is 70% attendance enough?`)
![Attendance 70 percent](screenshots/03-attendance-70-percent.png)

### 4. Multi-Topic Query (`When are exams and fees due?`)
![Multi-topic exams and fees](screenshots/04-multi-topic-exams-fees.png)

### 5. Missing Information (`What is the hostel Wi-Fi password?`)
![Missing info hostel Wi-Fi](screenshots/05-missing-info-hostel-wifi.png)

### 6. Scholarship Eligibility vs Guarantee (`Am I guaranteed a scholarship with 9.2 CGPA?`)
![Scholarship 9.2 CGPA](screenshots/06-scholarship-9-2-cgpa.png)

### 7. Blank Prompt Validation (`400 Bad Request`)
![Blank prompt validation 400](screenshots/07-validation-blank-prompt-400.png)

### 8. Terminal Tool Execution Logs
![Terminal tool logs](screenshots/08-terminal-tool-logs.png)

