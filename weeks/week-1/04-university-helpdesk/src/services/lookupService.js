import { universityInformation } from "../data/universityInformation.js";

const TOPIC_ALIASES = Object.freeze({
  exam: "examination",
  exams: "examination",
  examinations: "examination",
  fee: "fees",
  assignment: "assignments",
  scholarships: "scholarship"
});

/**
 * Normalize a topic string by trimming, collapsing internal whitespace, and lowercasing.
 * @param {unknown} topic
 * @returns {string}
 */
export function normalizeTopic(topic) {
  if (typeof topic !== "string") {
    return "";
  }
  return topic.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Return the list of canonical university topics available in the knowledge base.
 * @param {readonly { topic: string, information: string }[]} [records]
 * @returns {string[]}
 */
export function getAvailableTopics(records = universityInformation) {
  return records.map((record) => record.topic);
}

/**
 * Look up university policy information by topic using deterministic JavaScript matching.
 * Supports case-insensitive matching, whitespace normalization, and common singular/plural aliases.
 * @param {unknown} topic
 * @param {readonly { topic: string, information: string }[]} [records]
 * @returns {{
 *   found: true,
 *   topic: string,
 *   information: string
 * } | {
 *   found: false,
 *   requestedTopic: string,
 *   availableTopics: string[],
 *   message: string
 * }}
 */
export function lookupUniversityInformation(topic, records = universityInformation) {
  const normalized = normalizeTopic(topic);
  const availableTopics = getAvailableTopics(records);

  if (!normalized) {
    return {
      found: false,
      requestedTopic: "",
      availableTopics,
      message: "Topic must be a non-empty string."
    };
  }

  const canonicalTopic = TOPIC_ALIASES[normalized] ?? normalized;
  const match = records.find((record) => normalizeTopic(record.topic) === canonicalTopic);

  if (!match) {
    return {
      found: false,
      requestedTopic: normalized,
      availableTopics,
      message: `No university information found for topic "${normalized}".`
    };
  }

  return {
    found: true,
    topic: match.topic,
    information: match.information
  };
}
