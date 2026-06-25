import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Default paths for MCP tools.
 * Override via environment variables or pass explicit paths in tool calls.
 *
 * Monorepo layout: repo-root/demo-playwright-tests (sibling of release-readiness-mcp).
 */
const moduleDir = dirname(fileURLToPath(import.meta.url));
const monorepoPlaywrightProject = resolve(
  moduleDir,
  "../../../demo-playwright-tests"
);

export const DEFAULT_PLAYWRIGHT_PROJECT =
  process.env.PLAYWRIGHT_PROJECT_PATH ?? monorepoPlaywrightProject;

export const DEFAULT_REPORT_PATH =
  process.env.PLAYWRIGHT_REPORT_PATH ?? "reports/playwright-report.json";
