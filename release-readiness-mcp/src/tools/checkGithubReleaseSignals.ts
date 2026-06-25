import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getGithubReleaseSignals } from "../connectors/githubConnector.js";
import { textError, textResult } from "../utils/formatToolResult.js";

/**
 * MCP Tool: check_github_release_signals
 * Fetches live GitHub release blockers and recent deployment/CI failures.
 */
export function registerCheckGithubReleaseSignals(server: McpServer): void {
  server.registerTool(
    "check_github_release_signals",
    {
      description:
        "Check GitHub for open release-blocker issues and recent deployment or CI failures. Requires GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO env vars.",
    },
    async () => {
      try {
        const signals = await getGithubReleaseSignals();

        const issueLines =
          signals.blockingIssueTitles.length > 0
            ? signals.blockingIssueTitles.map((t) => `  - ${t}`).join("\n")
            : "  - None";

        return textResult(
          [
            "GitHub Release Signals",
            "======================",
            `Source: ${signals.source}`,
            `Configured: ${signals.configured ? "yes" : "no"}`,
            signals.message ? `Note: ${signals.message}` : "",
            "",
            `Blocking label: ${signals.blockingLabel}`,
            `Open blocking issues: ${signals.openBlockingIssues}`,
            issueLines,
            "",
            `Recent deployment failures: ${signals.recentDeploymentFailures}`,
            `Recent failed workflow runs: ${signals.recentFailedWorkflowRuns}`,
          ]
            .filter(Boolean)
            .join("\n")
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return textError(`Failed to check GitHub release signals: ${message}`);
      }
    }
  );
}
