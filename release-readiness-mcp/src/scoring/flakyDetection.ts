import type {
  FlakyTestAnalysis,
  PlaywrightReport,
  RiskSeverity,
} from "../types/releaseTypes.js";

function getFlakyRiskLevel(count: number): RiskSeverity {
  if (count === 0) return "LOW";
  if (count === 1) return "MEDIUM";
  if (count < 3) return "HIGH";
  return "CRITICAL";
}

export function detectFlakyTests(report: PlaywrightReport): FlakyTestAnalysis {
  const flakyTests = report.tests
    .filter((t) => t.status === "flaky")
    .map((t) => ({
      name: t.name,
      file: t.file,
      retries: t.retries ?? 0,
    }));

  const flakyCount = flakyTests.length || report.summary.flaky;
  const riskLevel = getFlakyRiskLevel(flakyCount);

  let recommendation: string;
  if (flakyCount === 0) {
    recommendation = "No flaky tests detected. Test suite stability is good.";
  } else if (flakyCount === 1) {
    recommendation =
      "One flaky test detected. Investigate timing/network dependencies before release.";
  } else {
    recommendation =
      "Multiple flaky tests detected. Stabilize tests or quarantine before release.";
  }

  return { flakyCount, flakyTests, riskLevel, recommendation };
}
