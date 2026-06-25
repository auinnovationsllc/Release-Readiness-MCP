import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { DEFAULT_PLAYWRIGHT_PROJECT } from "../config/defaults.js";
import { reviewTestSuite } from "../scoring/suiteQuality.js";
import { loadQaGates } from "../connectors/playwrightReportConnector.js";
import { QA_GATES_URI } from "../resources/index.js";

/**
 * MCP Prompt: automation_quality_review
 * Pre-structures an automation framework quality review against QA standards.
 */
export function registerAutomationQualityReview(server: McpServer): void {
  server.registerPrompt(
    "automation_quality_review",
    {
      title: "Automation Quality Review",
      description:
        "Review Playwright automation framework quality against QA standards and suggest improvements.",
      argsSchema: {
        projectPath: z
          .string()
          .optional()
          .describe(
            "Path to Playwright project. Defaults to PLAYWRIGHT_PROJECT_PATH or demo-playwright-app-tests."
          ),
      },
    },
    async ({ projectPath }) => {
      const project = projectPath ?? DEFAULT_PLAYWRIGHT_PROJECT;
      const review = await reviewTestSuite(project);
      const gates = await loadQaGates();

      const violationSummary = review.violations
        .map((v) => `- [${v.type}] ${v.file}: ${v.detail}`)
        .join("\n");

      return {
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: [
                "Review the Playwright automation framework quality.",
                "",
                `Project: ${project}`,
                `QA Standards: ${QA_GATES_URI}`,
                "",
                "QA Gates:",
                gates,
                "",
                "Scan results:",
                `- Quality score: ${review.qualityScore}/100`,
                `- Files scanned: ${review.filesScanned}`,
                "",
                "Violations found:",
                violationSummary || "None",
                "",
                "Provide:",
                "1. Quality score assessment",
                "2. Violations grouped by severity",
                "3. Specific improvements with code examples where applicable",
                "4. Priority roadmap for automation hardening",
              ].join("\n"),
            },
          },
        ],
      };
    }
  );
}
