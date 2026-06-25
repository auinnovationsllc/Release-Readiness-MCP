export type TestStatus = "passed" | "failed" | "flaky" | "skipped";

export interface PlaywrightTestResult {
  name: string;
  file: string;
  status: TestStatus;
  critical?: boolean;
  retries?: number;
  error?: string;
  tags?: string[];
}

export interface PlaywrightReport {
  metadata?: {
    generatedAt?: string;
    project?: string;
    reportPath?: string;
  };
  summary: {
    total: number;
    passed: number;
    failed: number;
    flaky: number;
    skipped: number;
    criticalFailed: number;
    durationMs?: number;
  };
  tests: PlaywrightTestResult[];
}

/** Legacy summary-only report shape (backward compatible). */
export interface QaReportSummary {
  total: number;
  passed: number;
  failed: number;
  flaky: number;
  skipped: number;
  criticalFailed: number;
}

export type ReleaseStatus = "PASS" | "WARNING" | "FAIL";

export type RiskSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface ReleaseRisk {
  id: string;
  title: string;
  severity: RiskSeverity;
  detail: string;
}

export interface QaGateViolation {
  gate: string;
  passed: boolean;
  detail: string;
}

export interface ReleaseReadinessResult {
  score: number;
  status: ReleaseStatus;
  failedTestCount: number;
  flakyTestCount: number;
  criticalFailureCount: number;
  risks: ReleaseRisk[];
  gateViolations: QaGateViolation[];
  recommendation: string;
}

export interface FlakyTestAnalysis {
  flakyCount: number;
  flakyTests: Array<{ name: string; file: string; retries: number }>;
  riskLevel: RiskSeverity;
  recommendation: string;
}

export type SuiteViolationType =
  | "waitForTimeout"
  | "xpath"
  | "missingAssertion"
  | "duplicateCode"
  | "missingTags";

export interface SuiteViolation {
  file: string;
  type: SuiteViolationType;
  line?: number;
  detail: string;
}

export interface TestSuiteReview {
  qualityScore: number;
  filesScanned: number;
  violations: SuiteViolation[];
  recommendations: string[];
}

export interface ReleaseHistoryEntry {
  release: string;
  score: number;
  status: ReleaseStatus;
  date?: string;
}

export interface PlaywrightRunResult {
  total: number;
  passed: number;
  failed: number;
  reportPath: string;
  durationMs: number;
}
