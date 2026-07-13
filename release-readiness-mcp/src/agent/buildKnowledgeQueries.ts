import type { PlaywrightTestResult } from "../types/releaseTypes.js";

export function buildKnowledgeQuery(test: PlaywrightTestResult): string {
  const parts = [
    test.name,
    test.status,
    test.error ? stripAnsi(test.error).slice(0, 240) : undefined,
    test.tags?.join(" "),
  ].filter(Boolean);

  return parts.join(" ").trim();
}

export function getTestsForKnowledgeLookup(
  tests: PlaywrightTestResult[]
): PlaywrightTestResult[] {
  return tests.filter(
    (test) => test.status === "failed" || test.status === "flaky"
  );
}

function stripAnsi(text: string): string {
  return text.replace(/\u001b\[[0-9;]*m/g, "");
}
