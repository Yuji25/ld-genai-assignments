import "dotenv/config";

const PORT = Number(process.env.PORT) || 8084;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const DELAY_MS = Number(process.env.TEST_DELAY_MS) || 8000;

const TEST_CASES = [
  {
    name: "1. Library hours paraphrase (9 PM entry)",
    payload: { prompt: "Can I enter the library at 9 PM?" },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "2. Fee payment deadline",
    payload: { prompt: "When must I pay fees?" },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "3. Attendance threshold check (70%)",
    payload: { prompt: "Is 70% attendance enough?" },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "4. Multi-topic query (exams and fees)",
    payload: { prompt: "When are exams and fees due?" },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "5. Missing information (hostel Wi-Fi password)",
    payload: { prompt: "What is the hostel Wi-Fi password?" },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "6. Scholarship eligibility vs guarantee (9.2 CGPA)",
    payload: { prompt: "Am I guaranteed a scholarship with 9.2 CGPA?" },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "7. Validation check (blank prompt -> HTTP 400)",
    payload: { prompt: "   " },
    expectedStatus: 400,
    isAiCall: false
  }
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log(`Running Assignment 04 Acceptance Tests against ${BASE_URL}/helpdesk/chat`);
  console.log(`Free-tier pacing delay between AI requests: ${DELAY_MS} ms\n`);

  let passed = 0;

  for (let i = 0; i < TEST_CASES.length; i += 1) {
    const tc = TEST_CASES[i];
    if (tc.isAiCall && i > 0) {
      await sleep(DELAY_MS);
    }

    console.log(`=== ${tc.name} ===`);
    console.log("Request:", JSON.stringify(tc.payload));

    const res = await fetch(`${BASE_URL}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(tc.payload)
    });

    const body = await res.json();
    console.log(`HTTP Status: ${res.status} (expected: ${tc.expectedStatus})`);
    console.log("Response JSON:", JSON.stringify(body, null, 2));

    const statusOk = res.status === tc.expectedStatus;
    const shapeOk =
      tc.expectedStatus === 200
        ? typeof body?.response === "string" && body.response.trim().length > 0
        : typeof body?.error === "string" && body.error.trim().length > 0;

    if (statusOk && shapeOk) {
      passed += 1;
      console.log("Result: PASS\n");
    } else {
      console.error("Result: FAIL\n");
    }
  }

  console.log(`Summary: ${passed}/${TEST_CASES.length} acceptance checks passed.`);
  if (passed !== TEST_CASES.length) {
    process.exitCode = 1;
  }
}

run().catch((err) => {
  console.error("Verification script failed:", err.message);
  process.exitCode = 1;
});
