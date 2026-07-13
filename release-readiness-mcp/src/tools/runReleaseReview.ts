import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  DEFAULT_PLAYWRIGHT_PROJECT,
  DEFAULT_REPORT_PATH,
} from "../config/defaults.js";
import { runReleaseReviewAgent } from "../agent/releaseReviewAgent.js";
import { formatReleaseReviewReport } from "../agent/formatReleaseReview.js";
import { textError, textResult } from "../utils/formatToolResult.js";

/**
 * MCP Tool: run_release_review
 * Orchestrates readiness analysis, external signals, suite review, and RAG lookups.
 */
export function registerRunReleaseReview(server: McpServer): void {
  server.registerTool(
    "run_release_review",
    {
      description:
        "Run the multi-step AI release review agent: analyze readiness, check external signals, review suite quality, search knowledge for failed/flaky tests, and produce a Go/No-Go report.",
      inputSchema: {
        releaseVersion: z
          .string()
          .optional()
          .describe("Optional release version label (e.g. 1.4.0)."),
        reportPath: z
          .string()
          .default(DEFAULT_REPORT_PATH)
          .describe("Path to Playwright JSON report."),
        projectPath: z
          .string()
          .default(DEFAULT_PLAYWRIGHT_PROJECT)
          .describe("Path to Playwright project for suite quality review."),
        runPlaywrightTests: z
          .boolean()
          .default(false)
          .describe(
            "Whether to execute Playwright tests before analysis. Defaults to false and uses the latest report."
          ),
      },
    },
    async ({ releaseVersion, reportPath, projectPath, runPlaywrightTests }) => {
      try {
        const result = await runReleaseReviewAgent({
          releaseVersion,
          reportPath,
          projectPath,
          runPlaywrightTests,
        });

        return textResult(formatReleaseReviewReport(result));
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return textError(`Failed to run release review agent: ${message}`);
      }
    }
  );
}
