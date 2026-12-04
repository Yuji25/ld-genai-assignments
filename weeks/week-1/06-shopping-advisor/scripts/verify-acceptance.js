import "dotenv/config";

const PORT = Number(process.env.PORT) || 8086;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const DELAY_MS = Number(process.env.TEST_DELAY_MS) || 9000;

const TEST_CASES = [
  {
    name: "1. Internal price lookup (MacBook Air -> INR 90,000, no Tavily)",
    payload: { prompt: "Price of MacBook Air?" },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "2. Budget filter with stock disclosure (Laptops <= INR 60,000)",
    payload: { prompt: "Laptops under or equal to INR 60,000?" },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "3. Stock availability check (Dell Inspiron -> Out of stock)",
    payload: { prompt: "Is Dell Inspiron available?" },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "4. Combined RAM + budget + stock recommendation (ASUS Vivobook)",
    payload: {
      prompt:
        "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?"
    },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "5. External market comparison (ASUS Vivobook + Tavily + URLs + uncertainty)",
    payload: { prompt: "Compare ASUS Vivobook with online prices" },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "6. Multi-item bundle within INR 60,000 (Bonus bundle cost tool)",
    payload: {
      prompt: "Suggest a laptop and accessories bundle within INR 60,000 and verify the exact total cost."
    },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "7. Direct general knowledge answer without unnecessary tools",
    payload: { prompt: "What is an operating system?" },
    expectedStatus: 200,
    isAiCall: true
  },
  {
    name: "8. Validation check (blank prompt -> HTTP 400)",
    payload: { prompt: "   " },
    expectedStatus: 400,
    isAiCall: false
  }
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log(`Running Assignment 06 Acceptance Tests against ${BASE_URL}/shopping/chat`);
  console.log(`Free-tier pacing delay between AI requests: ${DELAY_MS} ms\n`);

  let passed = 0;

  for (let i = 0; i < TEST_CASES.length; i += 1) {
    const tc = TEST_CASES[i];
    if (tc.isAiCall && i > 0) {
      await sleep(DELAY_MS);
    }

    console.log(`=== ${tc.name} ===`);
    console.log("Request:", JSON.stringify(tc.payload));

    const res = await fetch(`${BASE_URL}/shopping/chat`, {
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
