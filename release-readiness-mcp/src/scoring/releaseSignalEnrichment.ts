import type { DatadogReleaseSignal } from "../connectors/datadogConnector.js";
import type { GithubReleaseSignal } from "../connectors/githubConnector.js";
import type { JiraReleaseSignal } from "../connectors/jiraConnector.js";
import type {
  QaGateViolation,
  ReleaseReadinessResult,
  ReleaseRisk,
  ReleaseStatus,
} from "../types/releaseTypes.js";

export interface ExternalReleaseSignals {
  github: GithubReleaseSignal;
  jira: JiraReleaseSignal;
  datadog: DatadogReleaseSignal;
}

function downgradeStatus(
  current: ReleaseStatus,
  target: ReleaseStatus
): ReleaseStatus {
  const order: ReleaseStatus[] = ["PASS", "WARNING", "FAIL"];
  return order.indexOf(target) > order.indexOf(current) ? target : current;
}

function buildGithubRisks(signals: GithubReleaseSignal): ReleaseRisk[] {
  if (signals.source !== "live") return [];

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

function buildJiraRisks(signals: JiraReleaseSignal): ReleaseRisk[] {
  if (signals.source !== "live") return [];

  const risks: ReleaseRisk[] = [];

  if (signals.unresolvedCriticalBugs > 0) {
    risks.push({
      id: "jira-critical-bugs",
      title: "Unresolved critical Jira bugs",
      severity: "CRITICAL",
      detail: `${signals.unresolvedCriticalBugs} critical bug(s) open in ${signals.projectKey}.`,
    });
  }

  if (signals.unresolvedHighBugs > 0) {
    risks.push({
      id: "jira-high-bugs",
      title: "Unresolved high-priority Jira bugs",
      severity: signals.unresolvedHighBugs >= 3 ? "HIGH" : "MEDIUM",
      detail: `${signals.unresolvedHighBugs} high-priority bug(s) open in ${signals.projectKey}.`,
    });
  }

  return risks;
}

function buildDatadogRisks(signals: DatadogReleaseSignal): ReleaseRisk[] {
  if (signals.source !== "live") return [];

  const risks: ReleaseRisk[] = [];

  if (signals.activeIncidents > 0) {
    risks.push({
      id: "datadog-incidents",
      title: "Active Datadog incidents",
      severity: "CRITICAL",
      detail: `${signals.activeIncidents} active production incident(s).`,
    });
  }

  if (signals.errorRatePercent >= 1) {
    risks.push({
      id: "datadog-error-rate",
      title: "Elevated production error rate",
      severity: signals.errorRatePercent >= 5 ? "HIGH" : "MEDIUM",
      detail: `Error rate is ${signals.errorRatePercent.toFixed(2)}% (threshold: 1%).`,
    });
  }

  if (signals.sloBurnRate >= 1) {
    risks.push({
      id: "datadog-slo-burn",
      title: "SLO burn rate elevated",
      severity: signals.sloBurnRate >= 2 ? "HIGH" : "MEDIUM",
      detail: `SLO burn rate is ${signals.sloBurnRate.toFixed(2)}x.`,
    });
  }

  return risks;
}

function buildGithubGates(signals: GithubReleaseSignal): QaGateViolation[] {
  if (signals.source !== "live") return [];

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

function buildJiraGates(signals: JiraReleaseSignal): QaGateViolation[] {
  if (signals.source !== "live") return [];

  return [
    {
      gate: "No unresolved critical Jira bugs",
      passed: signals.unresolvedCriticalBugs === 0,
      detail:
        signals.unresolvedCriticalBugs === 0
          ? "No critical bugs open in Jira."
          : `${signals.unresolvedCriticalBugs} critical bug(s) open.`,
    },
  ];
}

function buildDatadogGates(signals: DatadogReleaseSignal): QaGateViolation[] {
  if (signals.source !== "live") return [];

  return [
    {
      gate: "No active Datadog incidents",
      passed: signals.activeIncidents === 0,
      detail:
        signals.activeIncidents === 0
          ? "No active production incidents."
          : `${signals.activeIncidents} active incident(s).`,
    },
    {
      gate: "Production error rate below 1%",
      passed: signals.errorRatePercent < 1,
      detail: `Error rate is ${signals.errorRatePercent.toFixed(2)}%.`,
    },
  ];
}

function getUpdatedRecommendation(
  gateViolations: QaGateViolation[],
  baseRecommendation: string
): string {
  const blockingGates = gateViolations.filter((g) => !g.passed);

  if (blockingGates.length > 0) {
    return `Do not release. QA gate violations: ${blockingGates.map((g) => g.gate).join("; ")}.`;
  }

  return baseRecommendation;
}

/** Merges GitHub, Jira, and Datadog signals into a Playwright-based readiness result. */
export function enrichWithExternalSignals(
  result: ReleaseReadinessResult,
  signals: ExternalReleaseSignals
): ReleaseReadinessResult {
  const { github, jira, datadog } = signals;
  const hasLiveSignals =
    github.source === "live" ||
    jira.source === "live" ||
    datadog.source === "live";

  if (!hasLiveSignals) {
    return result;
  }

  const risks = [
    ...result.risks,
    ...buildGithubRisks(github),
    ...buildJiraRisks(jira),
    ...buildDatadogRisks(datadog),
  ];

  const gateViolations = [
    ...result.gateViolations,
    ...buildGithubGates(github),
    ...buildJiraGates(jira),
    ...buildDatadogGates(datadog),
  ];

  let status = result.status;

  if (
    github.openBlockingIssues > 0 ||
    jira.unresolvedCriticalBugs > 0 ||
    datadog.activeIncidents > 0
  ) {
    status = downgradeStatus(status, "FAIL");
  } else if (
    github.recentDeploymentFailures > 0 ||
    jira.unresolvedHighBugs > 0 ||
    datadog.errorRatePercent >= 1 ||
    datadog.sloBurnRate >= 1
  ) {
    status = downgradeStatus(status, "WARNING");
  }

  const hasBlockingGates = gateViolations.some((g) => !g.passed);

  return {
    ...result,
    status: hasBlockingGates && status === "PASS" ? "WARNING" : status,
    risks,
    gateViolations,
    recommendation: getUpdatedRecommendation(gateViolations, result.recommendation),
  };
}

/** @deprecated Use enrichWithExternalSignals */
export function enrichWithGithubSignals(
  result: ReleaseReadinessResult,
  github: GithubReleaseSignal
): ReleaseReadinessResult {
  return enrichWithExternalSignals(result, {
    github,
    jira: {
      unresolvedCriticalBugs: 0,
      unresolvedHighBugs: 0,
      source: "mock",
      configured: false,
      projectKey: "",
      openIssueKeys: [],
      message: "",
    },
    datadog: {
      errorRatePercent: 0,
      activeIncidents: 0,
      sloBurnRate: 0,
      source: "mock",
      configured: false,
      message: "",
    },
  });
}
