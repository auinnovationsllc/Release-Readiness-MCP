import { describe, expect, it } from "vitest";
import {
  buildKnowledgeQuery,
  getTestsForKnowledgeLookup,
} from "../src/agent/buildKnowledgeQueries.js";
import type { PlaywrightTestResult } from "../src/types/releaseTypes.js";

describe("buildKnowledgeQuery", () => {
  it("combines test name, status, and error text", () => {
    const query = buildKnowledgeQuery({
      name: "inventory page shows expected welcome banner",
      file: "tests/login-failure.spec.ts",
      status: "failed",
      error: "Expected Welcome to the Store",
    });

    expect(query).toContain("inventory page");
    expect(query).toContain("failed");
    expect(query).toContain("Welcome to the Store");
  });
});

describe("getTestsForKnowledgeLookup", () => {
  it("returns only failed and flaky tests", () => {
    const tests: PlaywrightTestResult[] = [
      { name: "pass", file: "a.spec.ts", status: "passed" },
      { name: "fail", file: "b.spec.ts", status: "failed" },
      { name: "flaky", file: "c.spec.ts", status: "flaky" },
      { name: "skip", file: "d.spec.ts", status: "skipped" },
    ];

    const filtered = getTestsForKnowledgeLookup(tests);
    expect(filtered).toHaveLength(2);
    expect(filtered.map((test) => test.name)).toEqual(["fail", "flaky"]);
  });
});
