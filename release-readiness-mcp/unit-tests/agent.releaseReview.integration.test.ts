import { beforeAll, describe, expect, it } from "vitest";
import { runReleaseReviewAgent } from "../src/agent/releaseReviewAgent.js";
import { buildKnowledgeIndex } from "../src/rag/indexKnowledge.js";

/** Bundled sample report committed under release-readiness-mcp/reports (CI-safe). */
const SAMPLE_REPORT_PATH =
  "../release-readiness-mcp/reports/playwright-report.json";

describe("runReleaseReviewAgent", () => {
  beforeAll(async () => {
    await buildKnowledgeIndex({
      includePlaywrightReport: true,
      reportPath: "reports/playwright-report.json",
    });
  });

  it("orchestrates readiness, external signals, suite review, and RAG matches", async () => {
    const result = await runReleaseReviewAgent({
      releaseVersion: "1.4.0",
      reportPath: SAMPLE_REPORT_PATH,
      knowledgeSearchLimit: 2,
    });

    expect(result.releaseVersion).toBe("1.4.0");
    expect(result.readiness.score).toBeGreaterThanOrEqual(0);
    expect(result.readiness.score).toBeLessThanOrEqual(100);
    expect(["GO", "GO WITH CAUTION", "NO-GO"]).toContain(result.goNoGo);
    expect(result.suiteReview.filesScanned).toBeGreaterThan(0);
    expect(result.executiveSummary.length).toBeGreaterThan(0);
    expect(result.nextSteps.length).toBeGreaterThan(0);

    if (result.knowledgeMatches.length > 0) {
      expect(result.knowledgeMatches[0]?.query.length).toBeGreaterThan(0);
    }
  });
});
