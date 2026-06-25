import type {
  PlaywrightReport,
  QaGateViolation,
  ReleaseReadinessResult,
  ReleaseRisk,
  ReleaseStatus,
} from "../types/releaseTypes.js";

function getStatusFromScore(score: number): ReleaseStatus {
  if (score >= 90) return "PASS";
  if (score >= 75) return "WARNING";
  return "FAIL";
}

function buildRisks(report: PlaywrightReport): ReleaseRisk[] {
  const risks: ReleaseRisk[] = [];
  const { summary, tests } = report;

  if (summary.criticalFailed > 0) {
    risks.push({
      id: "critical-failures",
      title: "Critical test failures",
      severity: "CRITICAL",
      detail: `${summary.criticalFailed} critical test(s) failed. Blocks release.`,
    });
  }

  const failedTests = tests.filter((t) => t.status === "failed");
  for (const test of failedTests.filter((t) => !t.critical)) {
    risks.push({
      id: `failed-${test.name}`,
      title: `Failed: ${test.name}`,
      severity: "HIGH",
      detail: test.error ?? "Test failed without error message.",
    });
  }

  const flakyTests = tests.filter((t) => t.status === "flaky");
  if (flakyTests.length > 0) {
    risks.push({
      id: "flaky-tests",
      title: "Flaky test instability",
      severity: flakyTests.length >= 3 ? "HIGH" : "MEDIUM",
      detail: `${flakyTests.length} flaky test(s): ${flakyTests.map((t) => t.name).join(", ")}`,
    });
  }

  if (summary.skipped > 0) {
    risks.push({
      id: "skipped-tests",
      title: "Skipped test coverage gap",
      severity: "LOW",
      detail: `${summary.skipped} test(s) were skipped.`,
    });
  }

  return risks;
}

export function evaluateQaGates(report: PlaywrightReport): QaGateViolation[] {
  const { summary, tests } = report;
  const smokeTests = tests.filter(
    (t) => t.tags?.includes("smoke") || t.name.includes("@smoke")
  );
  const failedSmoke = smokeTests.filter((t) => t.status === "failed");

  return [
    {
      gate: "No critical failures allowed",
      passed: summary.criticalFailed === 0,
      detail:
        summary.criticalFailed === 0
          ? "No critical failures detected."
          : `${summary.criticalFailed} critical failure(s) found.`,
    },
    {
      gate: "Smoke tests must pass",
      passed: failedSmoke.length === 0,
      detail:
        failedSmoke.length === 0
          ? "All smoke tests passed."
          : `Failed smoke tests: ${failedSmoke.map((t) => t.name).join(", ")}`,
    },
    {
      gate: "Flaky test count must be below 3",
      passed: summary.flaky < 3,
      detail: `${summary.flaky} flaky test(s) detected.`,
    },
    {
      gate: "Release readiness score must be >= 75",
      passed: true, // evaluated after score calculation; updated in calculateReleaseReadiness
      detail: "Evaluated after score calculation.",
    },
  ];
}

function getRecommendation(
  status: ReleaseStatus,
  report: PlaywrightReport,
  gateViolations: QaGateViolation[]
): string {
  const blockingGates = gateViolations.filter((g) => !g.passed);

  if (blockingGates.length > 0) {
    return `Do not release. QA gate violations: ${blockingGates.map((g) => g.gate).join("; ")}.`;
  }

  if (status === "PASS") {
    return "Ready to release. Monitor non-critical issues post-release.";
  }

  if (status === "WARNING") {
    return "Release with caution. Review failures and flaky tests before promoting broadly.";
  }

  if (report.summary.criticalFailed > 0) {
    return "Do not release. Resolve all critical failures and rerun automation.";
  }

  return "Do not release. Reduce failed/flaky tests and rerun the full QA suite.";
}

export function calculateReleaseReadiness(
  report: PlaywrightReport
): ReleaseReadinessResult {
  const { summary } = report;

  const rawScore =
    100 -
    summary.failed * 10 -
    summary.flaky * 5 -
    summary.skipped * 2 -
    summary.criticalFailed * 20;

  const score = Math.max(0, Math.min(100, rawScore));
  const status = getStatusFromScore(score);
  const risks = buildRisks(report);

  const gateViolations = evaluateQaGates(report);
  const scoreGate = gateViolations.find(
    (g) => g.gate === "Release readiness score must be >= 75"
  );
  if (scoreGate) {
    scoreGate.passed = score >= 75;
    scoreGate.detail = `Score is ${score}/100.`;
  }

  return {
    score,
    status,
    failedTestCount: summary.failed,
    flakyTestCount: summary.flaky,
    criticalFailureCount: summary.criticalFailed,
    risks,
    gateViolations,
    recommendation: getRecommendation(status, report, gateViolations),
  };
}
