import { access, readFile } from "node:fs/promises";
import { z } from "zod";
import type { PlaywrightReport, QaReportSummary } from "../types/releaseTypes.js";
import {
  resolveProjectPath,
  resolveReportPath,
  type PathResolveBase,
} from "../utils/paths.js";
import {
  isNativePlaywrightReport,
  parseNativePlaywrightReport,
} from "./playwrightNativeParser.js";

const testResultSchema = z.object({
  name: z.string(),
  file: z.string(),
  status: z.enum(["passed", "failed", "flaky", "skipped"]),
  critical: z.boolean().optional(),
  retries: z.number().nonnegative().optional(),
  error: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

const summarySchema = z.object({
  total: z.number().nonnegative(),
  passed: z.number().nonnegative(),
  failed: z.number().nonnegative(),
  flaky: z.number().nonnegative(),
  skipped: z.number().nonnegative(),
  criticalFailed: z.number().nonnegative(),
  durationMs: z.number().nonnegative().optional(),
});

const playwrightReportSchema = z.object({
  metadata: z
    .object({
      generatedAt: z.string().optional(),
      project: z.string().optional(),
      reportPath: z.string().optional(),
    })
    .optional(),
  summary: summarySchema,
  tests: z.array(testResultSchema).default([]),
});

/** Legacy flat report format (backward compatible with MVP sample-report.json). */
const legacyReportSchema = summarySchema;

export interface LoadPlaywrightReportOptions {
  /** "cwd" for MCP tools (default). "project" for bundled server resources. */
  resolveFrom?: PathResolveBase;
}

export interface LoadedPlaywrightReport {
  report: PlaywrightReport;
  resolvedPath: string;
  requestedPath: string;
}

async function assertReportExists(absolutePath: string): Promise<void> {
  try {
    await access(absolutePath);
  } catch {
    throw new Error(`Report file not found: ${absolutePath}`);
  }
}

function parseReportFile(parsed: unknown, requestedPath: string): PlaywrightReport {
  if (isNativePlaywrightReport(parsed)) {
    return parseNativePlaywrightReport(parsed);
  }

  const fullResult = playwrightReportSchema.safeParse(parsed);
  if (fullResult.success) {
    return fullResult.data;
  }

  const legacyResult = legacyReportSchema.safeParse(parsed);
  if (legacyResult.success) {
    return { summary: legacyResult.data, tests: [] };
  }

  throw new Error(`Invalid report format at ${requestedPath}`);
}

/**
 * MCP connector: loads Playwright JSON reports from the filesystem.
 * Relative paths resolve from process.cwd() unless resolveFrom: "project" is set.
 */
export async function loadPlaywrightReport(
  reportPath = "reports/playwright-report.json",
  options: LoadPlaywrightReportOptions = {}
): Promise<PlaywrightReport> {
  const loaded = await loadPlaywrightReportWithPath(reportPath, options);
  return loaded.report;
}

/** Loads a report and returns the resolved absolute path (for tool debugging). */
export async function loadPlaywrightReportWithPath(
  reportPath: string,
  options: LoadPlaywrightReportOptions = {}
): Promise<LoadedPlaywrightReport> {
  const resolveFrom = options.resolveFrom ?? "cwd";
  const absolutePath = resolveReportPath(reportPath, resolveFrom);

  // MCP servers must log to stderr — stdout is reserved for JSON-RPC.
  console.error(
    `[release-readiness-mcp] loadPlaywrightReport requested="${reportPath}" resolved="${absolutePath}" base="${resolveFrom === "cwd" ? "PLAYWRIGHT_PROJECT_PATH" : "projectRoot"}"`
  );

  await assertReportExists(absolutePath);

  const fileContent = await readFile(absolutePath, "utf-8");
  const parsed = JSON.parse(fileContent);
  const report = parseReportFile(parsed, reportPath);

  return {
    report,
    resolvedPath: absolutePath,
    requestedPath: reportPath,
  };
}

export async function loadQaGates(
  gatesPath = "resources/qa-gates.md"
): Promise<string> {
  const absolutePath = resolveProjectPath(gatesPath);
  return readFile(absolutePath, "utf-8");
}

export async function loadReleaseHistory(
  historyPath = "resources/release-history.json"
): Promise<string> {
  const absolutePath = resolveProjectPath(historyPath);
  return readFile(absolutePath, "utf-8");
}

/** @deprecated Use loadPlaywrightReport. Kept for backward compatibility. */
export async function loadQaReport(reportPath: string): Promise<QaReportSummary> {
  const report = await loadPlaywrightReport(reportPath);
  return report.summary;
}
