import type { GithubReleaseSignal } from "../connectors/githubConnector.js";
import type {
  QaGateViolation,
  ReleaseReadinessResult,
  ReleaseRisk,
  ReleaseStatus,
} from "../types/releaseTypes.js";

function downgradeStatus(
  current: ReleaseStatus,
  target: ReleaseStatus
): ReleaseStatus {
  const order: ReleaseStatus[] = ["PASS", "WARNING", "FAIL"];
  return order.indexOf(target) > order.indexOf(current) ? target : current;
}

function buildGithubRisks(signals: GithubReleaseSignal): ReleaseRisk[] {
  const risks: ReleaseRisk[] = [];

  if (signals.openBlockingIssues > 0) {
    const titles =
      signals.blockingIssueTitles.length > 0
        ? ` (${signals.blockingIssueTitles.join("; ")})`
        : "";
    risks.push({
      id: "github-blocking-issues",
      title: "Open GitHub release-blocker issues",
      severity: "CRITICAL",
      detail: `${signals.openBlockingIssues} open issue(s) labeled "${signals.blockingLabel}".${titles}`,
    });
  }

  if (signals.recentDeploymentFailures > 0) {
    risks.push({
      id: "github-deployment-failures",
      title: "Recent GitHub deployment/CI failures",
      severity: signals.recentDeploymentFailures >= 2 ? "HIGH" : "MEDIUM",
      detail: `${signals.recentDeploymentFailures} failed deployment or workflow run(s) in the lookback window.`,
    });
  }

  return risks;
}

function buildGithubGates(signals: GithubReleaseSignal): QaGateViolation[] {
  if (signals.source !== "live") {
    return [];
  }

  return [
    {
      gate: "No open GitHub release-blocker issues",
      passed: signals.openBlockingIssues === 0,
      detail:
        signals.openBlockingIssues === 0
          ? `No open issues with label "${signals.blockingLabel}".`
          : `${signals.openBlockingIssues} blocking issue(s) open.`,
    },
    {
      gate: "No recent GitHub deployment/CI failures",
      passed: signals.recentDeploymentFailures === 0,
      detail:
        signals.recentDeploymentFailures === 0
          ? "No failed deployments or workflow runs in the lookback window."
          : `${signals.recentDeploymentFailures} recent failure(s) detected.`,
    },
  ];
}

function getUpdatedRecommendation(
  status: ReleaseStatus,
  gateViolations: QaGateViolation[],
  baseRecommendation: string
): string {
  const blockingGates = gateViolations.filter((g) => !g.passed);

  if (blockingGates.length > 0) {
    return `Do not release. QA gate violations: ${blockingGates.map((g) => g.gate).join("; ")}.`;
  }

  if (status === "PASS") {
    return baseRecommendation;
  }

  return baseRecommendation;
}

/** Merges GitHub release signals into an existing Playwright-based readiness result. */
export function enrichWithGithubSignals(
  result: ReleaseReadinessResult,
  signals: GithubReleaseSignal
): ReleaseReadinessResult {
  if (signals.source !== "live") {
    return result;
  }

  const risks = [...result.risks, ...buildGithubRisks(signals)];
  const gateViolations = [...result.gateViolations, ...buildGithubGates(signals)];

  let status = result.status;
  if (signals.openBlockingIssues > 0) {
    status = downgradeStatus(status, "FAIL");
  } else if (signals.recentDeploymentFailures > 0) {
    status = downgradeStatus(status, "WARNING");
  }

  const hasBlockingGates = gateViolations.some((g) => !g.passed);

  return {
    ...result,
    status: hasBlockingGates && status === "PASS" ? "WARNING" : status,
    risks,
    gateViolations,
    recommendation: getUpdatedRecommendation(
      status,
      gateViolations,
      result.recommendation
    ),
  };
}
