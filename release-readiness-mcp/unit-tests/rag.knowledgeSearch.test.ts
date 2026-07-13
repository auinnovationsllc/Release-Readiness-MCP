import { describe, expect, it } from "vitest";
import { TfIdfEmbedder } from "../src/rag/embedder/tfidfEmbedder.js";
import { searchKnowledge } from "../src/rag/searchKnowledge.js";
import type { KnowledgeIndex } from "../src/rag/types.js";

async function buildFixtureIndex(): Promise<KnowledgeIndex> {
  const chunks = [
    {
      id: "runbook-1",
      source: "resources/knowledge/runbooks/flaky-inventory-test.md",
      sourceType: "runbook" as const,
      title: "Flaky Inventory Test Runbook",
      content:
        "The inventory item count test fails on first run and passes after retry. Flaky test guidance.",
      metadata: { tags: ["flaky"] },
    },
    {
      id: "runbook-2",
      source: "resources/knowledge/runbooks/login-banner-failure.md",
      sourceType: "runbook" as const,
      title: "Login Banner Failure Runbook",
      content:
        "Inventory page title shows Products instead of Welcome to the Store. Regression failure guidance.",
      metadata: { tags: ["regression"] },
    },
    {
      id: "history-1",
      source: "resources/release-history.json",
      sourceType: "release-history" as const,
      title: "Release 1.1.0",
      content: "Release 1.1.0 readiness score was 72/100. Status: FAIL.",
      metadata: { release: "1.1.0" },
    },
  ];

  const embedder = new TfIdfEmbedder();
  await embedder.buildIndex(chunks.map((chunk) => chunk.content));

  const indexedChunks = await Promise.all(
    chunks.map(async (chunk) => ({
      ...chunk,
      embedding: await embedder.embed(chunk.content),
    }))
  );

  return {
    version: 1,
    model: embedder.model,
    generatedAt: new Date().toISOString(),
    chunkCount: indexedChunks.length,
    vocabulary: embedder.getVocabulary(),
    idf: embedder.getIdf(),
    chunks: indexedChunks,
  };
}

describe("searchKnowledge", () => {
  it("returns flaky runbook for flaky inventory query", async () => {
    const index = await buildFixtureIndex();
    const results = await searchKnowledge({
      query: "flaky inventory retry",
      index,
      limit: 2,
    });

    expect(results.length).toBeGreaterThan(0);
    expect(results[0]?.chunk.source).toContain("flaky-inventory-test");
  });

  it("filters by source type", async () => {
    const index = await buildFixtureIndex();
    const results = await searchKnowledge({
      query: "release 1.1.0 fail",
      index,
      sourceType: "release-history",
      limit: 3,
    });

    expect(results).toHaveLength(1);
    expect(results[0]?.chunk.sourceType).toBe("release-history");
  });
});
