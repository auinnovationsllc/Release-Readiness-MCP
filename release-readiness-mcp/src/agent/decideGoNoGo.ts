import type { ReleaseReadinessResult } from "../types/releaseTypes.js";
import type { GoNoGoDecision } from "./types.js";

export function decideGoNoGo(readiness: ReleaseReadinessResult): GoNoGoDecision {
  const blockingGates = readiness.gateViolations.filter((gate) => !gate.passed);

  if (blockingGates.length > 0 || readiness.status === "FAIL") {
    return "NO-GO";
  }

  if (readiness.status === "WARNING") {
    return "GO WITH CAUTION";
  }

  return "GO";
}

export function buildExecutiveSummary(
  goNoGo: GoNoGoDecision,
  readiness: ReleaseReadinessResult
): string {
  if (goNoGo === "GO") {
    return `Release readiness score is ${readiness.score}/100 with status ${readiness.status}. QA gates passed and no blocking risks were identified.`;
  }

  if (goNoGo === "GO WITH CAUTION") {
    return `Release readiness score is ${readiness.score}/100 with status ${readiness.status}. Deployment may proceed with caution after reviewing failed, flaky, or skipped tests.`;
  }

  return `Release readiness score is ${readiness.score}/100 with status ${readiness.status}. QA gate violations or critical risks block release promotion.`;
}

export function buildNextSteps(
  goNoGo: GoNoGoDecision,
  readiness: ReleaseReadinessResult
): string[] {
  const steps: string[] = [];

  if (readiness.failedTestCount > 0) {
    steps.push("Review failed tests and compare against retrieved runbooks/RCA notes.");
  }

  if (readiness.flakyTestCount > 0) {
    steps.push("Investigate flaky tests and confirm retry behavior is acceptable.");
  }

  if (readiness.criticalFailureCount > 0) {
    steps.push("Resolve all critical failures before attempting another release.");
  }

  const failedGates = readiness.gateViolations.filter((gate) => !gate.passed);
  for (const gate of failedGates) {
    steps.push(`Address QA gate failure: ${gate.gate}`);
  }

  if (goNoGo === "GO") {
    steps.push("Proceed with release and monitor post-deploy signals.");
  } else if (goNoGo === "GO WITH CAUTION") {
    steps.push("Limit rollout scope and monitor closely after deployment.");
  } else {
    steps.push("Do not promote release until blockers are resolved and tests are rerun.");
  }

  return steps;
}
