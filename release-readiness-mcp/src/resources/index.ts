import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getGithubReleaseSignals } from "../connectors/githubConnector.js";
import {
  loadPlaywrightReport,
  loadQaGates,
  loadReleaseHistory,
} from "../connectors/playwrightReportConnector.js";

const PLAYWRIGHT_REPORT_URI = "resource://playwright-report";
const QA_GATES_URI = "resource://qa-gates";
const RELEASE_HISTORY_URI = "resource://release-history";
const GITHUB_SIGNALS_URI = "resource://github-release-signals";

/**
 * MCP Resources expose read-only data that clients can attach to context.
 * Unlike Tools (which execute actions), Resources provide structured information
 * the LLM can read before making decisions.
 */
export function registerResources(server: McpServer): void {
  server.registerResource(
    "playwright-report",
    PLAYWRIGHT_REPORT_URI,
    {
      title: "Latest Playwright Report",
      description: "Latest Playwright JSON test results including summary and per-test details.",
      mimeType: "application/json",
    },
    async () => {
      const report = await loadPlaywrightReport("reports/playwright-report.json", {
        resolveFrom: "project",
      });
      return {
        contents: [
          {
            uri: PLAYWRIGHT_REPORT_URI,
            mimeType: "application/json",
            text: JSON.stringify(report, null, 2),
          },
        ],
      };
    }
  );

  server.registerResource(
    "qa-gates",
    QA_GATES_URI,
    {
      title: "QA Gates",
      description: "QA governance rules and release gate criteria.",
      mimeType: "text/markdown",
    },
    async () => {
      const gates = await loadQaGates();
      return {
        contents: [
          {
            uri: QA_GATES_URI,
            mimeType: "text/markdown",
            text: gates,
          },
        ],
      };
    }
  );

  server.registerResource(
    "github-release-signals",
    GITHUB_SIGNALS_URI,
    {
      title: "GitHub Release Signals",
      description:
        "Live GitHub release blockers and recent deployment/CI failure counts.",
      mimeType: "application/json",
    },
    async () => {
      const signals = await getGithubReleaseSignals();
      return {
        contents: [
          {
            uri: GITHUB_SIGNALS_URI,
            mimeType: "application/json",
            text: JSON.stringify(signals, null, 2),
          },
        ],
      };
    }
  );

  server.registerResource(
    "release-history",
    RELEASE_HISTORY_URI,
    {
      title: "Release History",
      description: "Historical release readiness scores and statuses.",
      mimeType: "application/json",
    },
    async () => {
      const history = await loadReleaseHistory();
      return {
        contents: [
          {
            uri: RELEASE_HISTORY_URI,
            mimeType: "application/json",
            text: history,
          },
        ],
      };
    }
  );
}

export {
  GITHUB_SIGNALS_URI,
  PLAYWRIGHT_REPORT_URI,
  QA_GATES_URI,
  RELEASE_HISTORY_URI,
};
