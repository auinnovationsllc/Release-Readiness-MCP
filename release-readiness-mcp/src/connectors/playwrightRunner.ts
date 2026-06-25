import { spawn } from "node:child_process";
import { access } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_REPORT_PATH } from "../config/defaults.js";
import type { PlaywrightRunResult } from "../types/releaseTypes.js";
import { loadPlaywrightReport } from "./playwrightReportConnector.js";
import { resolveReportPath } from "../utils/paths.js";

function runCommand(
  command: string,
  args: string[],
  cwd: string
): Promise<{ exitCode: number; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on("error", reject);
    child.on("close", (code) => {
      resolve({ exitCode: code ?? 1, stdout, stderr });
    });
  });
}

/**
 * Runs Playwright tests in the target project and reads the JSON report.
 * Uses the project's playwright.config.ts reporter output.
 */
export async function executePlaywrightTests(
  projectPath: string,
  reportPath = DEFAULT_REPORT_PATH
): Promise<PlaywrightRunResult> {
  const absoluteProject = resolveReportPath(projectPath, "cwd");
  const absoluteReport = resolveReportPath(reportPath, "cwd");

  await access(absoluteProject).catch(() => {
    throw new Error(`Project path not found: ${projectPath}`);
  });

  const start = Date.now();
  const npx = process.platform === "win32" ? "npx.cmd" : "npx";
  const { exitCode, stderr } = await runCommand(
    npx,
    ["playwright", "test"],
    absoluteProject
  );

  if (stderr) {
    console.error(`[release-readiness-mcp] playwright stderr: ${stderr.slice(-500)}`);
  }

  await access(absoluteReport).catch(() => {
    throw new Error(
      `Playwright finished (exit ${exitCode}) but report not found at ${absoluteReport}. Ensure playwright.config.ts writes JSON to this path.`
    );
  });

  const report = await loadPlaywrightReport(reportPath, { resolveFrom: "cwd" });

  return {
    total: report.summary.total,
    passed: report.summary.passed,
    failed: report.summary.failed,
    reportPath: path.isAbsolute(reportPath)
      ? reportPath
      : path.relative(absoluteProject, absoluteReport) || reportPath,
    durationMs: Date.now() - start,
  };
}
