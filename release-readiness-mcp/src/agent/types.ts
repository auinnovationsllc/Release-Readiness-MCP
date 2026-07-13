import type {
  FlakyTestAnalysis,
  ReleaseReadinessResult,
  TestSuiteReview,
} from "../types/releaseTypes.js";
import type { ExternalReleaseSignals } from "../scoring/releaseSignalEnrichment.js";
import type { KnowledgeSearchResult } from "../rag/types.js";

export type GoNoGoDecision = "GO" | "GO WITH CAUTION" | "NO-GO";

export interface TestKnowledgeMatch {
  testName: string;
  testStatus: string;
  query: string;
  results: KnowledgeSearchResult[];
}

export interface ReleaseReviewResult {
  releaseVersion: string;
  generatedAt: string;
  reportPath: string;
  resolvedReportPath: string;
  projectPath: string;
  ranPlaywrightTests: boolean;
  readiness: ReleaseReadinessResult;
  externalSignals: ExternalReleaseSignals;
  flakyAnalysis: FlakyTestAnalysis;
  suiteReview: TestSuiteReview;
  knowledgeMatches: TestKnowledgeMatch[];
  goNoGo: GoNoGoDecision;
  executiveSummary: string;
  nextSteps: string[];
}

export interface ReleaseReviewAgentOptions {
  releaseVersion?: string;
  reportPath?: string;
  projectPath?: string;
  runPlaywrightTests?: boolean;
  knowledgeSearchLimit?: number;
}
