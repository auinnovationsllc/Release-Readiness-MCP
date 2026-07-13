import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getRagConfig } from "../config/rag.js";
import {
  formatKnowledgeSearchResults,
  searchKnowledge,
} from "../rag/searchKnowledge.js";
import { textError, textResult } from "../utils/formatToolResult.js";

/**
 * MCP Tool: search_release_knowledge
 * Retrieves similar QA runbooks, RCA notes, release history, and failure patterns.
 */
export function registerSearchReleaseKnowledge(server: McpServer): void {
  const config = getRagConfig();

  server.registerTool(
    "search_release_knowledge",
    {
      description:
        "Search the release knowledge base for similar failures, QA gates, runbooks, RCA notes, and historical release decisions.",
      inputSchema: {
        query: z
          .string()
          .describe(
            "Natural language query about failures, flaky tests, QA gates, or past releases."
          ),
        limit: z
          .number()
          .int()
          .min(1)
          .max(10)
          .default(config.searchDefaultLimit)
          .describe("Maximum number of knowledge chunks to return."),
        sourceType: z
          .enum([
            "runbook",
            "rca",
            "qa-gates",
            "release-history",
            "playwright-failure",
            "all",
          ])
          .default("all")
          .describe("Optional knowledge source filter."),
      },
    },
    async ({ query, limit, sourceType }) => {
      try {
        const results = await searchKnowledge({
          query,
          limit,
          sourceType,
        });

        return textResult(formatKnowledgeSearchResults(query, results));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return textError(`Failed to search release knowledge: ${message}`);
      }
    }
  );
}
