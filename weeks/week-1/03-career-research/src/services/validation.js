export const DEFAULT_WEEKS_AVAILABLE = 4;
export const MIN_WEEKS_AVAILABLE = 1;
export const MAX_WEEKS_AVAILABLE = 52;

/**
 * Check whether a value is a non-empty string after trimming whitespace.
 * @param {unknown} value
 * @returns {value is string}
 */
function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Validate the POST /career/analyze request body before invoking the agent.
 * @param {unknown} body
 * @returns {{
 *   ok: true,
 *   value: {
 *     targetRole: string,
 *     currentSkills: string[],
 *     experienceLevel: string,
 *     location: string,
 *     weeksAvailable: number
 *   }
 * } | {
 *   ok: false,
 *   error: string
 * }}
 */
export function validateCareerRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return {
      ok: false,
      error:
        "Request body must be a JSON object with targetRole, currentSkills, experienceLevel, and location."
    };
  }

  const { targetRole, currentSkills, experienceLevel, location, weeksAvailable } = body;

  if (!isNonEmptyString(targetRole)) {
    return {
      ok: false,
      error: "targetRole is required and must be a non-empty string."
    };
  }

  if (!Array.isArray(currentSkills)) {
    return {
      ok: false,
      error: "currentSkills is required and must be an array of non-empty strings."
    };
  }

  const normalizedSkills = [];
  for (let i = 0; i < currentSkills.length; i += 1) {
    if (!isNonEmptyString(currentSkills[i])) {
      return {
        ok: false,
        error: `currentSkills[${i}] must be a non-empty string.`
      };
    }
    normalizedSkills.push(currentSkills[i].trim());
  }

  if (!isNonEmptyString(experienceLevel)) {
    return {
      ok: false,
      error: "experienceLevel is required and must be a non-empty string."
    };
  }

  if (!isNonEmptyString(location)) {
    return {
      ok: false,
      error: "location is required and must be a non-empty string."
    };
  }

  let normalizedWeeks = DEFAULT_WEEKS_AVAILABLE;
  const hasWeeksAvailable = Object.hasOwn(body, "weeksAvailable") && weeksAvailable !== undefined;
  if (hasWeeksAvailable) {
    if (
      typeof weeksAvailable !== "number" ||
      !Number.isInteger(weeksAvailable) ||
      weeksAvailable < MIN_WEEKS_AVAILABLE ||
      weeksAvailable > MAX_WEEKS_AVAILABLE
    ) {
      return {
        ok: false,
        error: `weeksAvailable, when provided, must be an integer between ${MIN_WEEKS_AVAILABLE} and ${MAX_WEEKS_AVAILABLE}.`
      };
    }
    normalizedWeeks = weeksAvailable;
  }

  return {
    ok: true,
    value: {
      targetRole: targetRole.trim(),
      currentSkills: normalizedSkills,
      experienceLevel: experienceLevel.trim(),
      location: location.trim(),
      weeksAvailable: normalizedWeeks
    }
  };
}
