import { describe, expect, it } from "vitest";
import {
  buildExecutiveSummary,
  buildNextSteps,
  decideGoNoGo,
} from "../src/agent/decideGoNoGo.js";
import type { ReleaseReadinessResult } from "../src/types/releaseTypes.js";

function createReadiness(
  overrides: Partial<ReleaseReadinessResult> = {}
): ReleaseReadinessResult {
  return {
    score: 90,
    status: "PASS",
    failedTestCount: 0,
    flakyTestCount: 0,
    criticalFailureCount: 0,
    risks: [],
    gateViolations: [
      {
        gate: "Release readiness score must be >= 75",
        passed: true,
        detail: "Score is 90/100.",
      },
    ],
    recommendation: "Ready to release.",
    ...overrides,
  };
}

describe("decideGoNoGo", () => {
  it("returns GO for passing readiness", () => {
    expect(decideGoNoGo(createReadiness())).toBe("GO");
  });

  it("returns GO WITH CAUTION for warning readiness", () => {
    expect(
      decideGoNoGo(
        createReadiness({
          score: 83,
          status: "WARNING",
          failedTestCount: 1,
        })
      )
    ).toBe("GO WITH CAUTION");
  });

  it("returns NO-GO when a gate fails", () => {
    expect(
      decideGoNoGo(
        createReadiness({
          score: 60,
          status: "FAIL",
          gateViolations: [
            {
              gate: "Smoke tests must pass",
              passed: false,
              detail: "Failed smoke tests detected.",
            },
          ],
        })
      )
    ).toBe("NO-GO");
  });
});

describe("buildExecutiveSummary", () => {
  it("describes caution for warning releases", () => {
    const summary = buildExecutiveSummary(
      "GO WITH CAUTION",
      createReadiness({ score: 83, status: "WARNING" })
    );

    expect(summary).toContain("83/100");
    expect(summary).toContain("caution");
  });
});

describe("buildNextSteps", () => {
  it("includes remediation for failed tests", () => {
    const steps = buildNextSteps(
      "GO WITH CAUTION",
      createReadiness({ failedTestCount: 1 })
    );

    expect(steps.some((step) => step.includes("failed tests"))).toBe(true);
  });
});
