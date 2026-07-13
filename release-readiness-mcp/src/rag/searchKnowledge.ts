import { cosineSimilarity } from "./cosineSimilarity.js";
import { TfIdfEmbedder } from "./embedder/tfidfEmbedder.js";
import {
  ensureKnowledgeIndex,
  loadKnowledgeIndex,
} from "./indexKnowledge.js";
import type {
  KnowledgeIndex,
  KnowledgeSearchResult,
  KnowledgeSourceType,
} from "./types.js";

export interface SearchKnowledgeOptions {
  query: string;
  limit?: number;
  sourceType?: KnowledgeSourceType | "all";
  indexPath?: string;
  index?: KnowledgeIndex;
}

export async function searchKnowledge(
  options: SearchKnowledgeOptions
): Promise<KnowledgeSearchResult[]> {
  const query = options.query.trim();
  if (!query) {
    return [];
  }

  const index =
    options.index ??
    (await loadKnowledgeIndex(options.indexPath).catch(() =>
      ensureKnowledgeIndex(options.indexPath)
    ));

  const embedder = new TfIdfEmbedder();
  embedder.loadState(index.vocabulary, index.idf);
  const queryEmbedding = await embedder.embed(query);
  const limit = options.limit ?? 3;
  const sourceType = options.sourceType ?? "all";

  const ranked = index.chunks
    .filter((chunk) => sourceType === "all" || chunk.sourceType === sourceType)
    .map((chunk) => ({
      chunk: {
        id: chunk.id,
        source: chunk.source,
        sourceType: chunk.sourceType,
        title: chunk.title,
        content: chunk.content,
        metadata: chunk.metadata,
      },
      score: cosineSimilarity(queryEmbedding, chunk.embedding),
    }))
    .filter((result) => result.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);

  return ranked;
}

export function formatKnowledgeSearchResults(
  query: string,
  results: KnowledgeSearchResult[]
): string {
  if (results.length === 0) {
    return [
      "Release Knowledge Search",
      "========================",
      `Query: ${query}`,
      "Results: 0",
      "",
      "No matching knowledge chunks found. Run `npm run index-knowledge` to rebuild the index.",
    ].join("\n");
  }

  const lines = results.map((result, index) => {
    const excerpt = truncate(result.chunk.content.replace(/\s+/g, " ").trim(), 220);
    return [
      `${index + 1}. [${result.chunk.sourceType}] ${result.chunk.title} (score: ${result.score.toFixed(2)})`,
      `   Source: ${result.chunk.source}`,
      `   Excerpt: ${excerpt}`,
    ].join("\n");
  });

  return [
    "Release Knowledge Search",
    "========================",
    `Query: ${query}`,
    `Results: ${results.length}`,
    "",
    ...lines,
  ].join("\n");
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength - 3)}...`;
}
