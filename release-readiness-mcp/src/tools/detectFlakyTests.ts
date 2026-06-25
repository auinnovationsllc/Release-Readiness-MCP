import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DEFAULT_REPORT_PATH } from "../config/defaults.js";
import { loadPlaywrightReport } from "../connectors/playwrightReportConnector.js";
import { detectFlakyTests } from "../scoring/flakyDetection.js";
import { textError, textResult } from "../utils/formatToolResult.js";

/**
 * MCP Tool: detect_flaky_tests
 * Identifies flaky tests from a Playwright report and assesses risk level.
 */
export function registerDetectFlakyTests(server: McpServer): void {
  server.registerTool(
    "detect_flaky_tests",
    {
      description:
        "Analyze a Playwright report to identify flaky tests, count, names, and risk level.",
      inputSchema: {
        reportPath: z
          .string()
          .default(DEFAULT_REPORT_PATH)
          .describe("Path to Playwright JSON report."),
      },
    },
    async ({ reportPath }) => {
      try {
        const report = await loadPlaywrightReport(reportPath, { resolveFrom: "cwd" });
        const analysis = detectFlakyTests(report);

        const testLines =
          analysis.flakyTests.length > 0
            ? analysis.flakyTests
                .map(
                  (t) =>
                    `  - ${t.name}\n    File: ${t.file}\n    Retries: ${t.retries}`
                )
                .join("\n")
            : "  - None detected";

        return textResult(
          [
            "Flaky Test Analysis",
            "===================",
            `Flaky count: ${analysis.flakyCount}`,
            `Risk level: ${analysis.riskLevel}`,
            "",
            "Flaky tests:",
            testLines,
            "",
            `Recommendation: ${analysis.recommendation}`,
          ].join("\n")
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return textError(`Failed to detect flaky tests: ${message}`);
      }
    }
  );
}
