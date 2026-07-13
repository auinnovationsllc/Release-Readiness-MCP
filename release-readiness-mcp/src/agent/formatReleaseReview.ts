import { formatExternalSignalsSummary } from "../utils/formatExternalSignals.js";
import type { ReleaseReviewResult } from "./types.js";

export function formatReleaseReviewReport(result: ReleaseReviewResult): string {
  const riskLines =
    result.readiness.risks.length > 0
      ? result.readiness.risks
          .map((risk) => `  - [${risk.severity}] ${risk.title}: ${risk.detail}`)
          .join("\n")
      : "  - None identified";

  const gateLines = result.readiness.gateViolations
    .map(
      (gate) =>
        `  - ${gate.passed ? "PASS" : "FAIL"}: ${gate.gate} — ${gate.detail}`
    )
    .join("\n");

  const knowledgeLines =
    result.knowledgeMatches.length > 0
      ? result.knowledgeMatches
          .map((match) => formatKnowledgeMatch(match))
          .join("\n\n")
      : "  - No failed or flaky tests required knowledge lookup.";

  const nextStepLines = result.nextSteps.map((step) => `  - ${step}`).join("\n");

  return [
    "AI RELEASE REVIEW AGENT REPORT",
    "==============================",
    `Release version: ${result.releaseVersion}`,
    `Generated at: ${result.generatedAt}`,
    `Playwright tests executed: ${result.ranPlaywrightTests ? "yes" : "no"}`,
    `Report resolved: ${result.resolvedReportPath}`,
    "",
    `Release Score: ${result.readiness.score}/100`,
    `Status: ${result.readiness.status}`,
    `Go / No-Go: ${result.goNoGo}`,
    "",
    "Executive Summary:",
    `  ${result.executiveSummary}`,
    "",
    formatExternalSignalsSummary(result.externalSignals),
    "",
    "Coverage & Quality:",
    `  Failed tests: ${result.readiness.failedTestCount}`,
    `  Flaky tests: ${result.readiness.flakyTestCount}`,
    `  Critical failures: ${result.readiness.criticalFailureCount}`,
    `  Flaky risk level: ${result.flakyAnalysis.riskLevel}`,
    `  Automation quality score: ${result.suiteReview.qualityScore}/100`,
    `  Files scanned: ${result.suiteReview.filesScanned}`,
    "",
    "Risks:",
    riskLines,
    "",
    "QA Gate Results:",
    gateLines,
    "",
    "RAG Knowledge Matches:",
    knowledgeLines,
    "",
    "Recommended Next Steps:",
    nextStepLines,
    "",
    `Agent recommendation: ${result.readiness.recommendation}`,
  ].join("\n");
}

function formatKnowledgeMatch(
  match: ReleaseReviewResult["knowledgeMatches"][number]
): string {
  if (match.results.length === 0) {
    return `  - ${match.testName} (${match.testStatus})\n    No similar knowledge found for query: ${match.query}`;
  }

  const resultLines = match.results
    .map(
      (result, index) =>
        `    ${index + 1}. [${result.chunk.sourceType}] ${result.chunk.title} (score: ${result.score.toFixed(2)})\n       Source: ${result.chunk.source}`
    )
    .join("\n");

  return [
    `  - ${match.testName} (${match.testStatus})`,
    `    Query: ${match.query}`,
    resultLines,
  ].join("\n");
}

export function serializeReleaseReviewResult(
  result: ReleaseReviewResult
): string {
  return JSON.stringify(result, null, 2);
}
