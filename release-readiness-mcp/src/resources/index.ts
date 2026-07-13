import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  DATADOG_SIGNALS_URI,
  GITHUB_SIGNALS_URI,
  JIRA_SIGNALS_URI,
  PLAYWRIGHT_REPORT_URI,
  QA_GATES_URI,
  RELEASE_HISTORY_URI,
  RELEASE_KNOWLEDGE_URI,
} from "../constants/uris.js";
import { getDatadogReleaseSignals } from "../connectors/datadogConnector.js";
import { getGithubReleaseSignals } from "../connectors/githubConnector.js";
import { getJiraReleaseSignals } from "../connectors/jiraConnector.js";
import {
  ensureKnowledgeIndex,
  getKnowledgeIndexMetadata,
} from "../rag/indexKnowledge.js";
import {
  loadPlaywrightReport,
  loadQaGates,
  loadReleaseHistory,
} from "../connectors/playwrightReportConnector.js";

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
    "jira-release-signals",
    JIRA_SIGNALS_URI,
    {
      title: "Jira Release Signals",
      description: "Open critical and high-priority Jira bugs for the configured project.",
      mimeType: "application/json",
    },
    async () => {
      const signals = await getJiraReleaseSignals();
      return {
        contents: [
          {
            uri: JIRA_SIGNALS_URI,
            mimeType: "application/json",
            text: JSON.stringify(signals, null, 2),
          },
        ],
      };
    }
  );

  server.registerResource(
    "datadog-release-signals",
    DATADOG_SIGNALS_URI,
    {
      title: "Datadog Release Signals",
      description: "Production error rate, SLO burn rate, and active incidents.",
      mimeType: "application/json",
    },
    async () => {
      const signals = await getDatadogReleaseSignals();
      return {
        contents: [
          {
            uri: DATADOG_SIGNALS_URI,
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

  server.registerResource(
    "release-knowledge-index",
    RELEASE_KNOWLEDGE_URI,
    {
      title: "Release Knowledge Index",
      description:
        "Metadata for the local RAG knowledge index used by search_release_knowledge.",
      mimeType: "application/json",
    },
    async () => {
      const index = await ensureKnowledgeIndex();
      const metadata = getKnowledgeIndexMetadata(index);

      return {
        contents: [
          {
            uri: RELEASE_KNOWLEDGE_URI,
            mimeType: "application/json",
            text: JSON.stringify(metadata, null, 2),
          },
        ],
      };
    }
  );
}
