import "dotenv/config";
import assert from "node:assert/strict";

const port = process.env.PORT || "8083";
const baseUrl = process.env.BASE_URL || `http://127.0.0.1:${port}`;
const endpoint = `${baseUrl}/career/analyze`;
const aiDelayMs = Number(process.env.VERIFY_DELAY_MS ?? 6000);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const VALIDATION_CASES = [
  {
    name: "Validation 1: Missing targetRole -> HTTP 400",
    payload: {
      currentSkills: ["JavaScript", "Node.js"],
      experienceLevel: "Fresher",
      location: "India"
    },
    expectedStatus: 400
  },
  {
    name: "Validation 2: Invalid currentSkills (non-array) -> HTTP 400",
    payload: {
      targetRole: "Backend Developer",
      currentSkills: "Node.js",
      experienceLevel: "Fresher",
      location: "India"
    },
    expectedStatus: 400
  },
  {
    name: "Validation 3: Invalid bonus weeksAvailable (0) -> HTTP 400",
    payload: {
      targetRole: "Backend Developer",
      currentSkills: ["Node.js"],
      experienceLevel: "Fresher",
      location: "India",
      weeksAvailable: 0
    },
    expectedStatus: 400
  }
];

const AI_ACCEPTANCE_CASES = [
  {
    name: "Acceptance 1: Frontend role + React skills",
    payload: {
      targetRole: "Frontend Developer",
      currentSkills: ["HTML", "CSS", "JavaScript", "React"],
      experienceLevel: "Fresher",
      location: "India"
    }
  },
  {
    name: "Acceptance 2: Backend role + Node.js skills",
    payload: {
      targetRole: "Backend Developer",
      currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"],
      experienceLevel: "Fresher",
      location: "India"
    }
  },
  {
    name: "Acceptance 3: AI Engineer + empty skills [] (beginner)",
    payload: {
      targetRole: "AI Engineer",
      currentSkills: [],
      experienceLevel: "Beginner",
      location: "India"
    }
  },
  {
    name: "Acceptance 4: Different target location (Berlin, Germany)",
    payload: {
      targetRole: "Backend Developer",
      currentSkills: ["JavaScript", "Node.js", "PostgreSQL"],
      experienceLevel: "Junior",
      location: "Berlin, Germany"
    }
  },
  {
    name: "Acceptance 7 (Bonus): Custom weeksAvailable (6 weeks)",
    payload: {
      targetRole: "Full Stack Developer",
      currentSkills: ["JavaScript", "React", "Node.js"],
      experienceLevel: "Fresher",
      location: "Bengaluru, India",
      weeksAvailable: 6
    }
  }
];

async function postAnalysis(payload) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const data = await res.json();
  return { status: res.status, data };
}

async function run() {
  console.log(`Running Assignment 03 verification against ${endpoint}`);
  console.log(`Free-tier pacing delay between AI requests: ${aiDelayMs}ms\n`);

  let passed = 0;

  for (const testCase of VALIDATION_CASES) {
    console.log(`=== ${testCase.name} ===`);
    const { status, data } = await postAnalysis(testCase.payload);
    console.log(`HTTP ${status}:`, JSON.stringify(data));
    assert.equal(status, testCase.expectedStatus);
    assert.equal(typeof data.error, "string");
    assert.ok(data.error.trim().length > 0);
    passed += 1;
    console.log("");
  }

  for (let i = 0; i < AI_ACCEPTANCE_CASES.length; i += 1) {
    if (i > 0 && aiDelayMs > 0) {
      console.log(`Waiting ${aiDelayMs}ms to stay within 15 RPM free-tier limit...`);
      await sleep(aiDelayMs);
    }

    const testCase = AI_ACCEPTANCE_CASES[i];
    console.log(`=== ${testCase.name} ===`);
    const { status, data } = await postAnalysis(testCase.payload);
    console.log(`HTTP ${status}:`);
    console.log(JSON.stringify(data, null, 2));

    assert.equal(status, 200);
    assert.equal(typeof data.response, "string");
    assert.ok(data.response.trim().length > 0);
    assert.match(data.response, /https?:\/\//i, "Expected retrieved source URL(s) in response");

    passed += 1;
    console.log("");
  }

  console.log(`All ${passed} acceptance & validation checks passed!`);
}

run().catch((error) => {
  console.error("Verification failed:", error);
  process.exit(1);
});
