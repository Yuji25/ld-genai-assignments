const DEFAULT_PORT = 8084;
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_TEMPERATURE = 0.2;
const DEFAULT_MAX_OUTPUT_TOKENS = 1024;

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
 *   geminiModel: string,
 *   temperature: number,
 *   maxOutputTokens: number
 * }}
 */
export function loadConfig(env = process.env) {
  const geminiApiKey = requireSecretEnv(env, "GEMINI_API_KEY");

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

  return {
    port,
    geminiApiKey,
    geminiModel,
    temperature,
    maxOutputTokens
  };
}
