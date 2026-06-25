import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DEFAULT_PLAYWRIGHT_PROJECT } from "../config/defaults.js";
import { reviewTestSuite } from "../scoring/suiteQuality.js";
import { textError, textResult } from "../utils/formatToolResult.js";

/**
 * MCP Tool: review_test_suite
 * Scans Playwright test files for automation quality violations.
 */
export function registerReviewTestSuite(server: McpServer): void {
  server.registerTool(
    "review_test_suite",
    {
      description:
        "Review Playwright automation quality: waitForTimeout, XPath, missing assertions, duplicate code, and missing tags.",
      inputSchema: {
        projectPath: z
          .string()
          .default(DEFAULT_PLAYWRIGHT_PROJECT)
          .describe("Path to Playwright project containing tests/ directory."),
      },
    },
    async ({ projectPath }) => {
      try {
        const review = await reviewTestSuite(projectPath);

        const violationLines =
          review.violations.length > 0
            ? review.violations
                .map(
                  (v) =>
                    `  - [${v.type}] ${v.file}${v.line ? `:${v.line}` : ""}\n    ${v.detail}`
                )
                .join("\n")
            : "  - None detected";

        const recLines = review.recommendations
          .map((r) => `  - ${r}`)
          .join("\n");

        return textResult(
          [
            "Test Suite Quality Review",
            "=========================",
            `Quality score: ${review.qualityScore}/100`,
            `Files scanned: ${review.filesScanned}`,
            "",
            "Violations:",
            violationLines,
            "",
            "Recommendations:",
            recLines,
          ].join("\n")
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return textError(`Failed to review test suite: ${message}`);
      }
    }
  );
}
