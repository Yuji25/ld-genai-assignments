import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { universityInformation } from "../data/universityInformation.js";
import { getAvailableTopics, lookupUniversityInformation } from "../services/lookupService.js";

/**
 * Create the custom LangChain tool for retrieving official university policy information.
 * Logs every execution (topic and match status) to the console for observability.
 * @param {readonly { topic: string, information: string }[]} [records]
 */
export function createUniversityInformationTool(records = universityInformation) {
  const availableTopics = getAvailableTopics(records);

  return tool(
    async ({ topic }) => {
      console.log(`[Tool Execution] get_university_information called with:`, JSON.stringify({ topic }));

      const result = lookupUniversityInformation(topic, records);

      console.log(
        `[Tool Result] get_university_information:`,
        JSON.stringify({
          found: result.found,
          topic: result.found ? result.topic : result.requestedTopic
        })
      );

      return JSON.stringify(result);
    },
    {
      name: "get_university_information",
      description:
        `Retrieve official internal university policy information for a single topic. Available topics include: ${availableTopics.join(", ")}. Returns the matching policy record or a structured not-found result.`,
      schema: z.object({
        topic: z
          .string()
          .trim()
          .min(1, "Topic must be a non-empty string.")
          .describe(
            `The university policy topic to look up (for example: ${availableTopics.join(", ")}).`
          )
      })
    }
  );
}
