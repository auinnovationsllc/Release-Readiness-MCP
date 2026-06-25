import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerAutomationQualityReview } from "./automationQualityReview.js";
import { registerQaRiskAssessment } from "./qaRiskAssessment.js";
import { registerReleaseGoNoGoReview } from "./releaseGoNoGoReview.js";

/** Registers all MCP prompts with the server instance. */
export function registerPrompts(server: McpServer): void {
  registerReleaseGoNoGoReview(server);
  registerQaRiskAssessment(server);
  registerAutomationQualityReview(server);
}
