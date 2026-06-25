import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DEFAULT_PLAYWRIGHT_PROJECT } from "../config/defaults.js";
import type { PlaywrightRunResult } from "../types/releaseTypes.js";
import { textResult } from "../utils/formatToolResult.js";
import { resolveReportPath } from "../utils/paths.js";

/**
 * Mock Playwright test execution.
 * TODO: Replace with real execution via `npx playwright test --reporter=json`.
 * TODO: Parse Playwright JSON output and write to reports/playwright-report.json.
 */
async function runPlaywrightTestsMock(
  projectPath: string
): Promise<PlaywrightRunResult> {
  const resolved = resolveReportPath(projectPath, "cwd");

  // Simulate test run delay
  await new Promise((resolve) => setTimeout(resolve, 100));

  return {
    total: 25,
    passed: 22,
    failed: 2,
    reportPath: "reports/playwright-report.json",
    durationMs: 125000,
  };
}

/**
 * MCP Tool: run_playwright_tests
 * Executes Playwright tests and generates the latest report (mock for now).
 */
export function registerRunPlaywrightTests(server: McpServer): void {
  server.registerTool(
    "run_playwright_tests",
    {
      description:
        "Execute Playwright tests for a project and generate the latest JSON report. Currently uses mock execution.",
      inputSchema: {
        projectPath: z
          .string()
          .default(DEFAULT_PLAYWRIGHT_PROJECT)
          .describe("Path to the Playwright project directory."),
      },
    },
    async ({ projectPath }) => {
      const result = await runPlaywrightTestsMock(projectPath);

      return textResult(
        [
          "Playwright Test Run (Mock)",
          "==========================",
          `Project: ${resolveReportPath(projectPath, "cwd")}`,
          `Total tests: ${result.total}`,
          `Passed: ${result.passed}`,
          `Failed: ${result.failed}`,
          `Duration: ${(result.durationMs / 1000).toFixed(1)}s`,
          `Report location: ${result.reportPath}`,
          "",
          "Note: Mock execution. TODO — wire real `npx playwright test` execution.",
        ].join("\n")
      );
    }
  );
}
