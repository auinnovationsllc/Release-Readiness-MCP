import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DEFAULT_PLAYWRIGHT_PROJECT } from "../config/defaults.js";
import { executePlaywrightTests } from "../connectors/playwrightRunner.js";
import { textError, textResult } from "../utils/formatToolResult.js";
import { resolveReportPath } from "../utils/paths.js";

/**
 * MCP Tool: run_playwright_tests
 * Executes Playwright tests and generates the latest JSON report.
 */
export function registerRunPlaywrightTests(server: McpServer): void {
  server.registerTool(
    "run_playwright_tests",
    {
      description:
        "Execute Playwright tests for a project and generate the latest JSON report via the project's playwright.config.ts.",
      inputSchema: {
        projectPath: z
          .string()
          .default(DEFAULT_PLAYWRIGHT_PROJECT)
          .describe("Path to the Playwright project directory."),
      },
    },
    async ({ projectPath }) => {
      try {
        const result = await executePlaywrightTests(projectPath);

        return textResult(
          [
            "Playwright Test Run",
            "===================",
            `Project: ${resolveReportPath(projectPath, "cwd")}`,
            `Total tests: ${result.total}`,
            `Passed: ${result.passed}`,
            `Failed: ${result.failed}`,
            `Duration: ${(result.durationMs / 1000).toFixed(1)}s`,
            `Report location: ${result.reportPath}`,
          ].join("\n")
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return textError(`Failed to run Playwright tests: ${message}`);
      }
    }
  );
}
