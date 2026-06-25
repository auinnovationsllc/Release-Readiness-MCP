import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DEFAULT_REPORT_PATH } from "../config/defaults.js";
import { getGithubReleaseSignals } from "../connectors/githubConnector.js";
import { loadPlaywrightReportWithPath } from "../connectors/playwrightReportConnector.js";
import { enrichWithGithubSignals } from "../scoring/githubEnrichment.js";
import { calculateReleaseReadiness } from "../scoring/releaseScoring.js";
import { textError, textResult } from "../utils/formatToolResult.js";

/**
 * MCP Tool: analyze_release_readiness
 * Calculates release score from a Playwright report and evaluates QA gates.
 */
export function registerAnalyzeReleaseReadiness(server: McpServer): void {
  server.registerTool(
    "analyze_release_readiness",
    {
      description:
        "Calculate release readiness score (0-100), status (PASS/WARNING/FAIL), risks, and recommendation from a Playwright JSON report file at reportPath.",
      inputSchema: {
        reportPath: z
          .string()
          .optional()
          .describe(
            "Path to Playwright JSON report. Relative paths resolve from process.cwd(). Defaults to reports/playwright-report.json only when omitted."
          ),
      },
    },
    async ({ reportPath }) => {
      const requestedPath = reportPath?.trim() || DEFAULT_REPORT_PATH;

      try {
        const { report, resolvedPath } = await loadPlaywrightReportWithPath(
          requestedPath,
          { resolveFrom: "cwd" }
        );
        const githubSignals = await getGithubReleaseSignals();
        const result = enrichWithGithubSignals(
          calculateReleaseReadiness(report),
          githubSignals
        );

        const riskLines =
          result.risks.length > 0
            ? result.risks
                .map((r) => `  - [${r.severity}] ${r.title}: ${r.detail}`)
                .join("\n")
            : "  - None identified";

        const gateLines = result.gateViolations
          .map((g) => `  - ${g.passed ? "PASS" : "FAIL"}: ${g.gate} — ${g.detail}`)
          .join("\n");

        return textResult(
          [
            "Release Readiness Analysis",
            "==========================",
            `Report requested: ${requestedPath}`,
            `Report resolved: ${resolvedPath}`,
            `Score: ${result.score}/100`,
            `Status: ${result.status}`,
            `Failed tests: ${result.failedTestCount}`,
            `Flaky tests: ${result.flakyTestCount}`,
            `Critical failures: ${result.criticalFailureCount}`,
            "",
            "GitHub Signals:",
            `  Source: ${githubSignals.source}`,
            `  Open blocking issues: ${githubSignals.openBlockingIssues}`,
            `  Recent deployment/CI failures: ${githubSignals.recentDeploymentFailures}`,
            githubSignals.message ? `  Note: ${githubSignals.message}` : "",
            "",
            "Risks:",
            riskLines,
            "",
            "QA Gate Results:",
            gateLines,
            "",
            `Recommendation: ${result.recommendation}`,
          ].join("\n")
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return textError(
          `Failed to analyze release readiness for "${requestedPath}": ${message}`
        );
      }
    }
  );
}
