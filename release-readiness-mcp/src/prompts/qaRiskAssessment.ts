import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  DATADOG_SIGNALS_URI,
  GITHUB_SIGNALS_URI,
  JIRA_SIGNALS_URI,
  PLAYWRIGHT_REPORT_URI,
} from "../constants/uris.js";
import { getExternalReleaseSignals } from "../connectors/externalSignals.js";
import { loadPlaywrightReport } from "../connectors/playwrightReportConnector.js";
import { detectFlakyTests } from "../scoring/flakyDetection.js";
import { enrichWithExternalSignals } from "../scoring/releaseSignalEnrichment.js";
import { calculateReleaseReadiness } from "../scoring/releaseScoring.js";
import { formatExternalSignalsSummary } from "../utils/formatExternalSignals.js";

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
        "Identify highest release risks from test results and external signals, then suggest mitigation actions.",
    },
    async () => {
      const report = await loadPlaywrightReport("reports/playwright-report.json", {
        resolveFrom: "project",
      });
      const externalSignals = await getExternalReleaseSignals();
      const readiness = enrichWithExternalSignals(
        calculateReleaseReadiness(report),
        externalSignals
      );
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
                `Data sources: ${PLAYWRIGHT_REPORT_URI}, ${GITHUB_SIGNALS_URI}, ${JIRA_SIGNALS_URI}, ${DATADOG_SIGNALS_URI}`,
                "",
                "Release readiness:",
                `- Score: ${readiness.score}/100 (${readiness.status})`,
                `- Flaky risk level: ${flaky.riskLevel}`,
                "",
                formatExternalSignalsSummary(externalSignals),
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
