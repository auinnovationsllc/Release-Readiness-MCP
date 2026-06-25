import type { ExternalReleaseSignals } from "../scoring/releaseSignalEnrichment.js";

/** Formats external signal summary for tool and prompt output. */
export function formatExternalSignalsSummary(
  signals: ExternalReleaseSignals
): string {
  const { github, jira, datadog } = signals;

  return [
    "External Signals:",
    `  GitHub (${github.source}): ${github.openBlockingIssues} blocking issue(s), ${github.recentDeploymentFailures} deployment/CI failure(s)`,
    github.message ? `    Note: ${github.message}` : "",
    `  Jira (${jira.source}): ${jira.unresolvedCriticalBugs} critical, ${jira.unresolvedHighBugs} high-priority bug(s)`,
    jira.message ? `    Note: ${jira.message}` : "",
    `  Datadog (${datadog.source}): ${datadog.errorRatePercent.toFixed(2)}% error rate, ${datadog.activeIncidents} incident(s), ${datadog.sloBurnRate.toFixed(2)}x SLO burn`,
    datadog.message ? `    Note: ${datadog.message}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
