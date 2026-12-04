const DEFAULT_PORT = 8086;
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_TEMPERATURE = 0.2;
const DEFAULT_MAX_OUTPUT_TOKENS = 2048;
const DEFAULT_TAVILY_MAX_RESULTS = 5;
const DEFAULT_TAVILY_TOPIC = "general";
const DEFAULT_TAVILY_SEARCH_DEPTH = "basic";

const ALLOWED_TAVILY_TOPICS = ["general", "news", "finance"];
const ALLOWED_TAVILY_DEPTHS = ["basic", "advanced"];

/**
 * Parse and validate an integer environment variable.
 * @param {string | undefined} rawValue
 * @param {string} name
 * @param {number} defaultValue
 * @param {{ min?: number, max?: number }} [bounds]
 * @returns {number}
 */
function parseIntegerEnv(rawValue, name, defaultValue, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (rawValue === undefined || rawValue.trim() === "") {
    return defaultValue;
  }

  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`Invalid environment variable ${name}: expected an integer between ${min} and ${max}`);
  }

  return parsed;
}

/**
 * Parse and validate a floating-point environment variable.
 * @param {string | undefined} rawValue
 * @param {string} name
 * @param {number} defaultValue
 * @param {{ min?: number, max?: number }} [bounds]
 * @returns {number}
 */
function parseFloatEnv(rawValue, name, defaultValue, { min = 0, max = 2 } = {}) {
  if (rawValue === undefined || rawValue.trim() === "") {
    return defaultValue;
  }

  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new Error(`Invalid environment variable ${name}: expected a number between ${min} and ${max}`);
  }

  return parsed;
}

/**
 * Parse and validate an enum string environment variable.
 * @param {string | undefined} rawValue
 * @param {string} name
 * @param {string} defaultValue
 * @param {string[]} allowedValues
 * @returns {string}
 */
function parseEnumEnv(rawValue, name, defaultValue, allowedValues) {
  if (rawValue === undefined || rawValue.trim() === "") {
    return defaultValue;
  }

  const normalized = rawValue.trim().toLowerCase();
  if (!allowedValues.includes(normalized)) {
    throw new Error(`Invalid environment variable ${name}: expected one of ${allowedValues.join(", ")}`);
  }

  return normalized;
}

/**
 * Require a non-empty string environment variable without exposing its value.
 * @param {Record<string, string | undefined>} env
 * @param {string} name
 * @returns {string}
 */
function requireSecretEnv(env, name) {
  const value = typeof env[name] === "string" ? env[name].trim() : "";
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

/**
 * Load and validate application configuration from environment variables.
 * Never logs or exposes secret values in error messages.
 * @param {Record<string, string | undefined>} [env]
 * @returns {{
 *   port: number,
 *   geminiApiKey: string,
 *   tavilyApiKey: string,
 *   geminiModel: string,
 *   temperature: number,
 *   maxOutputTokens: number,
 *   tavilyMaxResults: number,
 *   tavilyTopic: "general" | "news" | "finance",
 *   tavilySearchDepth: "basic" | "advanced"
 * }}
 */
export function loadConfig(env = process.env) {
  const geminiApiKey = requireSecretEnv(env, "GEMINI_API_KEY");
  const tavilyApiKey = requireSecretEnv(env, "TAVILY_API_KEY");

  const geminiModel =
    typeof env.GEMINI_MODEL === "string" && env.GEMINI_MODEL.trim() !== ""
      ? env.GEMINI_MODEL.trim()
      : DEFAULT_MODEL;

  const port = parseIntegerEnv(env.PORT, "PORT", DEFAULT_PORT, { min: 1, max: 65535 });
  const temperature = parseFloatEnv(env.GEMINI_TEMPERATURE, "GEMINI_TEMPERATURE", DEFAULT_TEMPERATURE, {
    min: 0,
    max: 2
  });
  const maxOutputTokens = parseIntegerEnv(
    env.GEMINI_MAX_OUTPUT_TOKENS,
    "GEMINI_MAX_OUTPUT_TOKENS",
    DEFAULT_MAX_OUTPUT_TOKENS,
    { min: 1, max: 8192 }
  );

  const tavilyMaxResults = parseIntegerEnv(
    env.TAVILY_MAX_RESULTS,
    "TAVILY_MAX_RESULTS",
    DEFAULT_TAVILY_MAX_RESULTS,
    { min: 1, max: 20 }
  );
  const tavilyTopic = parseEnumEnv(
    env.TAVILY_TOPIC,
    "TAVILY_TOPIC",
    DEFAULT_TAVILY_TOPIC,
    ALLOWED_TAVILY_TOPICS
  );
  const tavilySearchDepth = parseEnumEnv(
    env.TAVILY_SEARCH_DEPTH,
    "TAVILY_SEARCH_DEPTH",
    DEFAULT_TAVILY_SEARCH_DEPTH,
    ALLOWED_TAVILY_DEPTHS
  );

  return {
    port,
    geminiApiKey,
    tavilyApiKey,
    geminiModel,
    temperature,
    maxOutputTokens,
    tavilyMaxResults,
    tavilyTopic,
    tavilySearchDepth
  };
}
