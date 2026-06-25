import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  GITHUB_SIGNALS_URI,
  JIRA_SIGNALS_URI,
  DATADOG_SIGNALS_URI,
  PLAYWRIGHT_REPORT_URI,
  QA_GATES_URI,
} from "../constants/uris.js";
import { getExternalReleaseSignals } from "../connectors/externalSignals.js";
import { loadPlaywrightReport, loadQaGates } from "../connectors/playwrightReportConnector.js";
import { enrichWithExternalSignals } from "../scoring/releaseSignalEnrichment.js";
import { calculateReleaseReadiness } from "../scoring/releaseScoring.js";
import { formatExternalSignalsSummary } from "../utils/formatExternalSignals.js";

/**
 * MCP Prompt: release_go_no_go_review
 * Prompts are reusable templates that pre-structure an LLM conversation.
 * They inject context (resources + instructions) so the client gets consistent output.
 */
export function registerReleaseGoNoGoReview(server: McpServer): void {
  server.registerPrompt(
    "release_go_no_go_review",
    {
      title: "Release Go/No-Go Review",
      description:
        "Analyze release readiness using Playwright report, QA gates, and external signals, then provide an executive deployment recommendation.",
      argsSchema: {
        releaseVersion: z
          .string()
          .optional()
          .describe("Optional release version label (e.g. 1.3.0)."),
      },
    },
    async ({ releaseVersion }) => {
      const report = await loadPlaywrightReport("reports/playwright-report.json", {
        resolveFrom: "project",
      });
      const gates = await loadQaGates();
      const externalSignals = await getExternalReleaseSignals();
      const readiness = enrichWithExternalSignals(
        calculateReleaseReadiness(report),
        externalSignals
      );
      const versionLabel = releaseVersion ?? "upcoming release";

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: [
                `Perform a Go/No-Go review for ${versionLabel}.`,
                "",
                "Use the following data sources:",
                `- Playwright Report (${PLAYWRIGHT_REPORT_URI})`,
                `- QA Gates (${QA_GATES_URI})`,
                `- GitHub Signals (${GITHUB_SIGNALS_URI})`,
                `- Jira Signals (${JIRA_SIGNALS_URI})`,
                `- Datadog Signals (${DATADOG_SIGNALS_URI})`,
                "",
                "Current readiness summary:",
                `- Score: ${readiness.score}/100`,
                `- Status: ${readiness.status}`,
                `- Critical failures: ${readiness.criticalFailureCount}`,
                `- Failed tests: ${readiness.failedTestCount}`,
                `- Flaky tests: ${readiness.flakyTestCount}`,
                "",
                formatExternalSignalsSummary(externalSignals),
                "",
                "QA Gates:",
                gates,
                "",
                "Playwright Report:",
                JSON.stringify(report, null, 2),
                "",
                "Provide:",
                "1. Go / No-Go / Go with Caution decision",
                "2. Key blockers (if any)",
                "3. Risk summary",
                "4. Recommended next steps before deployment",
                "5. Executive summary (2-3 sentences)",
              ].join("\n"),
            },
          },
        ],
      };
    }
  );
}
