import type {
  PlaywrightReport,
  PlaywrightTestResult,
  TestStatus,
} from "../types/releaseTypes.js";

interface NativePlaywrightSpec {
  title: string;
  ok?: boolean;
  tags?: string[];
  file?: string;
  tests?: Array<{
    status?: string;
    results?: Array<{
      status?: string;
      retry?: number;
      error?: { message?: string };
      errors?: Array<{ message?: string }>;
    }>;
  }>;
}

interface NativePlaywrightSuite {
  title?: string;
  file?: string;
  specs?: NativePlaywrightSpec[];
  suites?: NativePlaywrightSuite[];
}

interface NativePlaywrightReport {
  config?: { rootDir?: string; configFile?: string };
  suites?: NativePlaywrightSuite[];
  stats?: {
    expected?: number;
    unexpected?: number;
    flaky?: number;
    skipped?: number;
    duration?: number;
    startTime?: string;
  };
}

function mapNativeStatus(status?: string): TestStatus {
  switch (status) {
    case "expected":
      return "passed";
    case "unexpected":
      return "failed";
    case "flaky":
      return "flaky";
    case "skipped":
      return "skipped";
    case "passed":
    case "failed":
      return status;
    default:
      return "failed";
  }
}

function isCritical(tags: string[], title: string): boolean {
  return (
    tags.includes("critical") ||
    title.toLowerCase().includes("@critical") ||
    title.toLowerCase().includes("critical")
  );
}

function extractErrorMessage(
  results: NonNullable<NativePlaywrightSpec["tests"]>[number]["results"]
): string | undefined {
  if (!results?.length) return undefined;

  for (const result of results) {
    if (result.error?.message) return result.error.message.split("\n")[0];
    if (result.errors?.[0]?.message) {
      return result.errors[0].message.split("\n")[0];
    }
  }

  return undefined;
}

function walkSuites(
  suites: NativePlaywrightSuite[],
  parentTitles: string[],
  tests: PlaywrightTestResult[]
): void {
  for (const suite of suites) {
    const suiteTitles = suite.title ? [...parentTitles, suite.title] : parentTitles;

    for (const spec of suite.specs ?? []) {
      const name =
        suiteTitles.length > 0
          ? `${suiteTitles.join(" › ")} › ${spec.title}`
          : spec.title;
      const tags = spec.tags ?? [];
      const nativeTest = spec.tests?.[0];
      const status = mapNativeStatus(nativeTest?.status);
      const results = nativeTest?.results ?? [];
      const retries = results.length > 0 ? Math.max(...results.map((r) => r.retry ?? 0)) : 0;

      tests.push({
        name,
        file: spec.file ?? suite.file ?? "unknown",
        status,
        critical: isCritical(tags, spec.title),
        retries,
        error: extractErrorMessage(results),
        tags,
      });
    }

    if (suite.suites?.length) {
      walkSuites(suite.suites, suiteTitles, tests);
    }
  }
}

/** Converts Playwright JSON reporter output to the internal PlaywrightReport shape. */
export function parseNativePlaywrightReport(
  raw: NativePlaywrightReport
): PlaywrightReport {
  const tests: PlaywrightTestResult[] = [];
  walkSuites(raw.suites ?? [], [], tests);

  const stats = raw.stats ?? {};
  const passed = stats.expected ?? tests.filter((t) => t.status === "passed").length;
  const failed = stats.unexpected ?? tests.filter((t) => t.status === "failed").length;
  const flaky = stats.flaky ?? tests.filter((t) => t.status === "flaky").length;
  const skipped = stats.skipped ?? tests.filter((t) => t.status === "skipped").length;
  const total = passed + failed + flaky + skipped;
  const criticalFailed = tests.filter(
    (t) => t.status === "failed" && t.critical
  ).length;

  return {
    metadata: {
      generatedAt: stats.startTime,
      project: raw.config?.rootDir,
      reportPath: raw.config?.configFile,
    },
    summary: {
      total,
      passed,
      failed,
      flaky,
      skipped,
      criticalFailed,
      durationMs: stats.duration,
    },
    tests,
  };
}

export function isNativePlaywrightReport(
  parsed: unknown
): parsed is NativePlaywrightReport {
  if (!parsed || typeof parsed !== "object") return false;
  const obj = parsed as Record<string, unknown>;
  return "suites" in obj && "stats" in obj;
}
