import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getJiraReleaseSignals } from "../connectors/jiraConnector.js";
import { textError, textResult } from "../utils/formatToolResult.js";

/**
 * MCP Tool: check_jira_release_signals
 * Fetches open critical and high-priority Jira bugs for the configured project.
 */
export function registerCheckJiraReleaseSignals(server: McpServer): void {
  server.registerTool(
    "check_jira_release_signals",
    {
      description:
        "Check Jira for unresolved critical and high-priority bugs. Requires JIRA_BASE_URL, JIRA_EMAIL, JIRA_API_TOKEN, and JIRA_PROJECT_KEY.",
    },
    async () => {
      try {
        const signals = await getJiraReleaseSignals();

        const issueLines =
          signals.openIssueKeys.length > 0
            ? signals.openIssueKeys.map((k) => `  - ${k}`).join("\n")
            : "  - None";

        return textResult(
          [
            "Jira Release Signals",
            "====================",
            `Source: ${signals.source}`,
            `Configured: ${signals.configured ? "yes" : "no"}`,
            signals.message ? `Note: ${signals.message}` : "",
            "",
            `Project: ${signals.projectKey || "n/a"}`,
            `Unresolved critical bugs: ${signals.unresolvedCriticalBugs}`,
            `Unresolved high-priority bugs: ${signals.unresolvedHighBugs}`,
            issueLines,
          ]
            .filter(Boolean)
            .join("\n")
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return textError(`Failed to check Jira release signals: ${message}`);
      }
    }
  );
}
