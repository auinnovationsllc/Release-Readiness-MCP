import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import type { SuiteViolation, TestSuiteReview } from "../types/releaseTypes.js";
import { DEFAULT_PLAYWRIGHT_PROJECT } from "../config/defaults.js";
import { resolveReportPath } from "../utils/paths.js";

const TEST_FILE_PATTERN = /\.(spec|test)\.(ts|js|tsx|jsx)$/;

async function collectTestFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === "dist") continue;
      files.push(...(await collectTestFiles(fullPath)));
    } else if (TEST_FILE_PATTERN.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
}

function scanFileContent(filePath: string, content: string): SuiteViolation[] {
  const violations: SuiteViolation[] = [];
  const lines = content.split("\n");
  const relativeFile = filePath;

  lines.forEach((line, index) => {
    const lineNum = index + 1;

    if (/waitForTimeout\s*\(/.test(line)) {
      violations.push({
        file: relativeFile,
        type: "waitForTimeout",
        line: lineNum,
        detail: "Avoid waitForTimeout; use Playwright auto-waiting or explicit conditions.",
      });
    }

    if (/locator\s*\(\s*['"`]\/\//.test(line) || /page\.locator\s*\(\s*['"`]xpath/.test(line)) {
      violations.push({
        file: relativeFile,
        type: "xpath",
        line: lineNum,
        detail: "Avoid XPath selectors; prefer role, label, or test-id locators.",
      });
    }
  });

  const testBlocks = content.match(/test\s*\([^)]*\)/g) ?? [];
  const expectCount = (content.match(/\bexpect\s*\(/g) ?? []).length;

  if (testBlocks.length > 0 && expectCount === 0) {
    violations.push({
      file: relativeFile,
      type: "missingAssertion",
      detail: "File contains tests but no expect() assertions found.",
    });
  }

  for (const block of testBlocks) {
    if (!/@(smoke|regression|critical)/.test(block)) {
      violations.push({
        file: relativeFile,
        type: "missingTags",
        detail: `Test missing tag: ${block.slice(0, 60)}...`,
      });
    }
  }

  const duplicatePatterns = ["await page.goto(", "await page.getByRole("];
  for (const pattern of duplicatePatterns) {
    const occurrences = content.split(pattern).length - 1;
    if (occurrences >= 3) {
      violations.push({
        file: relativeFile,
        type: "duplicateCode",
        detail: `Repeated pattern "${pattern.trim()}" found ${occurrences} times. Consider Page Object Model.`,
      });
    }
  }

  return violations;
}

function buildRecommendations(violations: SuiteViolation[]): string[] {
  const recommendations: string[] = [];
  const types = new Set(violations.map((v) => v.type));

  if (types.has("waitForTimeout")) {
    recommendations.push("Replace waitForTimeout with locator-based waits.");
  }
  if (types.has("xpath")) {
    recommendations.push("Migrate XPath selectors to accessible role/label locators.");
  }
  if (types.has("missingAssertion")) {
    recommendations.push("Add explicit expect() assertions to every test.");
  }
  if (types.has("missingTags")) {
    recommendations.push("Tag tests with @smoke, @regression, or @critical for traceability.");
  }
  if (types.has("duplicateCode")) {
    recommendations.push("Extract shared flows into Page Objects or test helpers.");
  }
  if (recommendations.length === 0) {
    recommendations.push("Test suite meets QA automation standards.");
  }

  return recommendations;
}

/**
 * Scans a project directory for Playwright test quality violations.
 * Used by the review_test_suite MCP tool.
 */
export async function reviewTestSuite(
  projectPath = DEFAULT_PLAYWRIGHT_PROJECT
): Promise<TestSuiteReview> {
  const absolutePath = resolveReportPath(projectPath, "cwd");
  const pathStat = await stat(absolutePath).catch(() => null);

  if (!pathStat?.isDirectory()) {
    throw new Error(`Project path not found or not a directory: ${projectPath}`);
  }

  const testsDir = path.join(absolutePath, "tests");
  const testsDirExists = await stat(testsDir).catch(() => null);
  const scanRoot = testsDirExists?.isDirectory() ? testsDir : absolutePath;

  const files = await collectTestFiles(scanRoot);
  const violations: SuiteViolation[] = [];

  for (const file of files) {
    const content = await readFile(file, "utf-8");
    violations.push(...scanFileContent(file, content));
  }

  const penalty = Math.min(60, violations.length * 5);
  const qualityScore = Math.max(0, 100 - penalty);

  return {
    qualityScore,
    filesScanned: files.length,
    violations,
    recommendations: buildRecommendations(violations),
  };
}
