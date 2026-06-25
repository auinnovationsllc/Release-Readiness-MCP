import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  DEFAULT_PLAYWRIGHT_PROJECT,
  DEFAULT_REPORT_PATH,
} from "../config/defaults.js";
import { getGithubReleaseSignals } from "../connectors/githubConnector.js";
import { loadPlaywrightReport } from "../connectors/playwrightReportConnector.js";
import { detectFlakyTests } from "../scoring/flakyDetection.js";
import { enrichWithGithubSignals } from "../scoring/githubEnrichment.js";
import { calculateReleaseReadiness } from "../scoring/releaseScoring.js";
import { reviewTestSuite } from "../scoring/suiteQuality.js";
import { textError, textResult } from "../utils/formatToolResult.js";

/**
 * MCP Tool: generate_release_report
 * Produces an executive QA signoff report combining readiness, risks, and coverage.
 */
export function registerGenerateReleaseReport(server: McpServer): void {
  server.registerTool(
    "generate_release_report",
    {
      description:
        "Generate an executive QA signoff report with Go/No-Go recommendation, risks, coverage, and failed test summary.",
      inputSchema: {
        reportPath: z
          .string()
          .default(DEFAULT_REPORT_PATH)
          .describe("Path to Playwright JSON report."),
        projectPath: z
          .string()
          .default(DEFAULT_PLAYWRIGHT_PROJECT)
          .describe("Path to Playwright project for suite quality review."),
      },
    },
    async ({ reportPath, projectPath }) => {
      try {
        const report = await loadPlaywrightReport(reportPath, { resolveFrom: "cwd" });
        const githubSignals = await getGithubReleaseSignals();
        const readiness = enrichWithGithubSignals(
          calculateReleaseReadiness(report),
          githubSignals
        );
        const flaky = detectFlakyTests(report);
        const suiteReview = await reviewTestSuite(projectPath);

        const goNoGo =
          readiness.status === "PASS" &&
          readiness.gateViolations.every((g) => g.passed)
            ? "GO"
            : readiness.status === "WARNING"
              ? "GO WITH CAUTION"
              : "NO-GO";

        const failedTests = report.tests.filter((t) => t.status === "failed");
        const failedLines =
          failedTests.length > 0
            ? failedTests
                .map(
                  (t) =>
                    `  - ${t.name}${t.critical ? " [CRITICAL]" : ""}\n    ${t.error ?? "No error message"}`
                )
                .join("\n")
            : "  - None";

        const topRisks = readiness.risks
          .slice(0, 5)
          .map((r) => `  - [${r.severity}] ${r.title}`)
          .join("\n");

        const passedPct = report.summary.total
          ? Math.round((report.summary.passed / report.summary.total) * 100)
          : 0;

        return textResult(
          [
            "EXECUTIVE QA RELEASE REPORT",
            "============================",
            "",
            `Release Score: ${readiness.score}/100`,
            `Go / No-Go: ${goNoGo}`,
            "",
            "Top Risks:",
            topRisks || "  - None",
            "",
            "GitHub Signals:",
            `  Source: ${githubSignals.source}`,
            `  Open blocking issues: ${githubSignals.openBlockingIssues}`,
            `  Recent deployment/CI failures: ${githubSignals.recentDeploymentFailures}`,
            "",
            "Coverage Summary:",
            `  Total tests: ${report.summary.total}`,
            `  Passed: ${report.summary.passed} (${passedPct}%)`,
            `  Failed: ${report.summary.failed}`,
            `  Flaky: ${report.summary.flaky}`,
            `  Skipped: ${report.summary.skipped}`,
            `  Automation quality score: ${suiteReview.qualityScore}/100`,
            "",
            "Failed Tests Summary:",
            failedLines,
            "",
            "QA Signoff:",
            `  Status: ${readiness.status}`,
            `  Recommendation: ${readiness.recommendation}`,
            `  Signed off by: Release Readiness MCP (automated)`,
            `  Date: ${new Date().toISOString().split("T")[0]}`,
          ].join("\n")
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return textError(`Failed to generate release report: ${message}`);
      }
    }
  );
}
