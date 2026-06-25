import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getDatadogReleaseSignals } from "../connectors/datadogConnector.js";
import { textError, textResult } from "../utils/formatToolResult.js";

/**
 * MCP Tool: check_datadog_release_signals
 * Fetches production error rate, SLO burn, and active incidents from Datadog.
 */
export function registerCheckDatadogReleaseSignals(server: McpServer): void {
  server.registerTool(
    "check_datadog_release_signals",
    {
      description:
        "Check Datadog for production error rate, SLO burn rate, and active incidents. Requires DATADOG_API_KEY and DATADOG_APP_KEY.",
    },
    async () => {
      try {
        const signals = await getDatadogReleaseSignals();

        return textResult(
          [
            "Datadog Release Signals",
            "=======================",
            `Source: ${signals.source}`,
            `Configured: ${signals.configured ? "yes" : "no"}`,
            signals.message ? `Note: ${signals.message}` : "",
            "",
            `Error rate: ${signals.errorRatePercent.toFixed(2)}%`,
            `SLO burn rate: ${signals.sloBurnRate.toFixed(2)}x`,
            `Active incidents: ${signals.activeIncidents}`,
          ]
            .filter(Boolean)
            .join("\n")
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return textError(`Failed to check Datadog release signals: ${message}`);
      }
    }
  );
}
