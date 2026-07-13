import { describe, expect, it } from "vitest";
import { chunkDocument } from "../src/rag/chunkDocument.js";
import type { KnowledgeDocument } from "../src/rag/types.js";

describe("chunkDocument", () => {
  it("splits markdown by headings", () => {
    const document: KnowledgeDocument = {
      source: "resources/knowledge/runbooks/example.md",
      sourceType: "runbook",
      title: "example",
      content: [
        "# Flaky Inventory Test",
        "First section about flaky inventory behavior.",
        "",
        "## Triage",
        "Check retry count and Playwright trace.",
      ].join("\n"),
    };

    const chunks = chunkDocument(document);

    expect(chunks.length).toBeGreaterThanOrEqual(2);
    expect(chunks.some((chunk) => chunk.content.includes("flaky inventory"))).toBe(
      true
    );
    expect(chunks.some((chunk) => chunk.content.includes("retry count"))).toBe(true);
  });
});
