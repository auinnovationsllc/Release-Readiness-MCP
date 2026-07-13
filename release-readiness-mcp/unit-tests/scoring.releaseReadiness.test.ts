import { describe, expect, it } from "vitest";
import {
  isNativePlaywrightReport,
  parseNativePlaywrightReport,
} from "../src/connectors/playwrightNativeParser.js";
import { enrichWithExternalSignals } from "../src/scoring/releaseSignalEnrichment.js";
import { calculateReleaseReadiness } from "../src/scoring/releaseScoring.js";
import type { PlaywrightReport } from "../src/types/releaseTypes.js";

const sampleReport: PlaywrightReport = {
  summary: {
    total: 10,
    passed: 8,
    failed: 1,
    flaky: 1,
    skipped: 0,
    criticalFailed: 0,
  },
  tests: [
    {
      name: "login @smoke",
      file: "tests/login.spec.ts",
      status: "passed",
      tags: ["smoke"],
    },
    {
      name: "checkout",
      file: "tests/checkout.spec.ts",
      status: "failed",
      error: "Timeout",
    },
    {
      name: "flaky test",
      file: "tests/flaky.spec.ts",
      status: "flaky",
      retries: 1,
    },
  ],
};

describe("calculateReleaseReadiness", () => {
  it("scores passing report as PASS", () => {
    const result = calculateReleaseReadiness({
      summary: {
        total: 5,
        passed: 5,
        failed: 0,
        flaky: 0,
        skipped: 0,
        criticalFailed: 0,
      },
      tests: [],
    });

    expect(result.score).toBe(100);
    expect(result.status).toBe("PASS");
  });

  it("applies penalty for failures and flaky tests", () => {
    const result = calculateReleaseReadiness(sampleReport);

    expect(result.score).toBe(85);
    expect(result.status).toBe("WARNING");
    expect(result.failedTestCount).toBe(1);
    expect(result.flakyTestCount).toBe(1);
  });
});

describe("enrichWithExternalSignals", () => {
  it("downgrades status when GitHub blockers are present", () => {
    const base = calculateReleaseReadiness(sampleReport);
    const enriched = enrichWithExternalSignals(base, {
      github: {
        openBlockingIssues: 2,
        recentDeploymentFailures: 0,
        source: "live",
        configured: true,
        blockingLabel: "release-blocker",
        blockingIssueTitles: ["#1 Blocker"],
        recentFailedWorkflowRuns: 0,
      },
      jira: {
        unresolvedCriticalBugs: 0,
        unresolvedHighBugs: 0,
        source: "mock",
        configured: false,
        projectKey: "",
        openIssueKeys: [],
      },
      datadog: {
        errorRatePercent: 0,
        activeIncidents: 0,
        sloBurnRate: 0,
        source: "mock",
        configured: false,
      },
    });

    expect(enriched.status).toBe("FAIL");
    expect(enriched.risks.some((r) => r.id === "github-blocking-issues")).toBe(true);
  });
});

describe("parseNativePlaywrightReport", () => {
  it("detects native Playwright JSON reporter shape", () => {
    const native = {
      suites: [{ specs: [] }],
      stats: { expected: 1, unexpected: 0, flaky: 0, skipped: 0 },
    };

    expect(isNativePlaywrightReport(native)).toBe(true);
  });

  it("maps native report to internal summary", () => {
    const parsed = parseNativePlaywrightReport({
      suites: [
        {
          title: "Login",
          specs: [
            {
              title: "user can sign in",
              ok: true,
              file: "tests/login.spec.ts",
              tags: ["smoke"],
              tests: [
                {
                  status: "expected",
                  results: [{ status: "passed", retry: 0 }],
                },
              ],
            },
          ],
        },
      ],
      stats: {
        expected: 1,
        unexpected: 0,
        flaky: 0,
        skipped: 0,
        duration: 1200,
      },
    });

    expect(parsed.summary.total).toBe(1);
    expect(parsed.summary.passed).toBe(1);
    expect(parsed.tests[0]?.status).toBe("passed");
  });
});
