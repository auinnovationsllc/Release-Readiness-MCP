import { describe, expect, it } from "vitest";
import { extractPlaywrightFailureDocuments } from "../src/rag/sources/loadKnowledgeSources.js";
import type { PlaywrightReport } from "../src/types/releaseTypes.js";

describe("extractPlaywrightFailureDocuments", () => {
  it("creates knowledge documents for failed and flaky tests", () => {
    const report: PlaywrightReport = {
      summary: {
        total: 2,
        passed: 0,
        failed: 1,
        flaky: 1,
        skipped: 0,
        criticalFailed: 0,
      },
      tests: [
        {
          name: "login failure",
          file: "tests/login-failure.spec.ts",
          status: "failed",
          error: "Expected Welcome to the Store",
        },
        {
          name: "flaky inventory",
          file: "tests/flaky.spec.ts",
          status: "flaky",
          retries: 1,
        },
      ],
    };

    const documents = extractPlaywrightFailureDocuments(
      report,
      "reports/playwright-report.json"
    );

    expect(documents).toHaveLength(2);
    expect(documents[0]?.sourceType).toBe("playwright-failure");
    expect(documents[0]?.content).toContain("Welcome to the Store");
    expect(documents[1]?.title).toBe("flaky inventory");
  });
});
