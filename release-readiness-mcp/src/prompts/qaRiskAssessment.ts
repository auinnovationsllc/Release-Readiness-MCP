import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { loadPlaywrightReport } from "../connectors/playwrightReportConnector.js";
import { calculateReleaseReadiness } from "../scoring/releaseScoring.js";
import { detectFlakyTests } from "../scoring/flakyDetection.js";
import { PLAYWRIGHT_REPORT_URI } from "../resources/index.js";

/**
 * MCP Prompt: qa_risk_assessment
 * Pre-structures a risk assessment conversation with severity and mitigation steps.
 */
export function registerQaRiskAssessment(server: McpServer): void {
  server.registerPrompt(
    "qa_risk_assessment",
    {
      title: "QA Risk Assessment",
      description:
        "Identify highest release risks from test results and suggest mitigation actions.",
    },
    async () => {
      const report = await loadPlaywrightReport("reports/playwright-report.json", {
        resolveFrom: "project",
      });
      const readiness = calculateReleaseReadiness(report);
      const flaky = detectFlakyTests(report);

      const riskTable = readiness.risks
        .map(
          (r) =>
            `| ${r.title} | ${r.severity} | ${r.detail} | Investigate and resolve before release |`
        )
        .join("\n");

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: [
                "Perform a QA risk assessment for the upcoming release.",
                "",
                `Data source: ${PLAYWRIGHT_REPORT_URI}`,
                "",
                "Release readiness:",
                `- Score: ${readiness.score}/100 (${readiness.status})`,
                `- Flaky risk level: ${flaky.riskLevel}`,
                "",
                "Known risks:",
                riskTable || "No risks identified.",
                "",
                "Provide:",
                "1. Risk table with columns: Risk | Severity | Impact | Suggested Action",
                "2. Top 3 highest-priority risks",
                "3. Mitigation plan with owners and timelines",
                "4. Residual risk after mitigation",
              ].join("\n"),
            },
          },
        ],
      };
    }
  );
}
