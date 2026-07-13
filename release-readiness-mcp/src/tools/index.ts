import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerAnalyzeReleaseReadiness } from "./analyzeReleaseReadiness.js";
import { registerCheckDatadogReleaseSignals } from "./checkDatadogReleaseSignals.js";
import { registerCheckGithubReleaseSignals } from "./checkGithubReleaseSignals.js";
import { registerCheckJiraReleaseSignals } from "./checkJiraReleaseSignals.js";
import { registerDetectFlakyTests } from "./detectFlakyTests.js";
import { registerGenerateReleaseReport } from "./generateReleaseReport.js";
import { registerReviewTestSuite } from "./reviewTestSuite.js";
import { registerRunPlaywrightTests } from "./runPlaywrightTests.js";
import { registerRunReleaseReview } from "./runReleaseReview.js";
import { registerSearchReleaseKnowledge } from "./searchReleaseKnowledge.js";

/** Registers all MCP tools with the server instance. */
export function registerTools(server: McpServer): void {
  registerAnalyzeReleaseReadiness(server);
  registerRunPlaywrightTests(server);
  registerDetectFlakyTests(server);
  registerReviewTestSuite(server);
  registerGenerateReleaseReport(server);
  registerCheckGithubReleaseSignals(server);
  registerCheckJiraReleaseSignals(server);
  registerCheckDatadogReleaseSignals(server);
  registerSearchReleaseKnowledge(server);
  registerRunReleaseReview(server);
}
