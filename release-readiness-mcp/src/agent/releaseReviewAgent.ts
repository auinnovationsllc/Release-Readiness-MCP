import {
  DEFAULT_PLAYWRIGHT_PROJECT,
  DEFAULT_REPORT_PATH,
} from "../config/defaults.js";
import { getExternalReleaseSignals } from "../connectors/externalSignals.js";
import { executePlaywrightTests } from "../connectors/playwrightRunner.js";
import { loadPlaywrightReportWithPath } from "../connectors/playwrightReportConnector.js";
import { ensureKnowledgeIndex } from "../rag/indexKnowledge.js";
import { searchKnowledge } from "../rag/searchKnowledge.js";
import type { KnowledgeIndex } from "../rag/types.js";
import { detectFlakyTests } from "../scoring/flakyDetection.js";
import { enrichWithExternalSignals } from "../scoring/releaseSignalEnrichment.js";
import { calculateReleaseReadiness } from "../scoring/releaseScoring.js";
import { reviewTestSuite } from "../scoring/suiteQuality.js";
import {
  buildExecutiveSummary,
  buildNextSteps,
  decideGoNoGo,
} from "./decideGoNoGo.js";
import {
  buildKnowledgeQuery,
  getTestsForKnowledgeLookup,
} from "./buildKnowledgeQueries.js";
import type {
  ReleaseReviewAgentOptions,
  ReleaseReviewResult,
  TestKnowledgeMatch,
} from "./types.js";

/**
 * Multi-step release review agent.
 * Reuses the same business logic as MCP tools — runnable from CLI, CI, or MCP.
 */
export async function runReleaseReviewAgent(
  options: ReleaseReviewAgentOptions = {}
): Promise<ReleaseReviewResult> {
  const reportPath = options.reportPath ?? DEFAULT_REPORT_PATH;
  const projectPath = options.projectPath ?? DEFAULT_PLAYWRIGHT_PROJECT;
  const releaseVersion = options.releaseVersion ?? "upcoming release";
  const knowledgeSearchLimit = options.knowledgeSearchLimit ?? 2;
  let ranPlaywrightTests = false;

  if (options.runPlaywrightTests) {
    await executePlaywrightTests(projectPath, reportPath);
    ranPlaywrightTests = true;
  }

  const knowledgeIndex = await ensureKnowledgeIndex();

  const { report, resolvedPath } = await loadPlaywrightReportWithPath(
    reportPath,
    { resolveFrom: "cwd" }
  );
  const externalSignals = await getExternalReleaseSignals();
  const readiness = enrichWithExternalSignals(
    calculateReleaseReadiness(report),
    externalSignals
  );
  const flakyAnalysis = detectFlakyTests(report);
  const suiteReview = await reviewTestSuite(projectPath);
  const knowledgeMatches = await searchKnowledgeForTests(
    getTestsForKnowledgeLookup(report.tests),
    knowledgeSearchLimit,
    knowledgeIndex
  );

  const goNoGo = decideGoNoGo(readiness);

  return {
    releaseVersion,
    generatedAt: new Date().toISOString(),
    reportPath,
    resolvedReportPath: resolvedPath,
    projectPath,
    ranPlaywrightTests,
    readiness,
    externalSignals,
    flakyAnalysis,
    suiteReview,
    knowledgeMatches,
    goNoGo,
    executiveSummary: buildExecutiveSummary(goNoGo, readiness),
    nextSteps: buildNextSteps(goNoGo, readiness),
  };
}

async function searchKnowledgeForTests(
  tests: ReturnType<typeof getTestsForKnowledgeLookup>,
  limit: number,
  index: KnowledgeIndex
): Promise<TestKnowledgeMatch[]> {
  const matches: TestKnowledgeMatch[] = [];

  for (const test of tests) {
    const query = buildKnowledgeQuery(test);
    const results = await searchKnowledge({ query, limit, index });
    matches.push({
      testName: test.name,
      testStatus: test.status,
      query,
      results,
    });
  }

  return matches;
}
