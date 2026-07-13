import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DEFAULT_KNOWLEDGE_INDEX_PATH,
  getRagConfig,
} from "../config/rag.js";
import { resolveProjectPath } from "../utils/paths.js";
import { chunkDocument } from "./chunkDocument.js";
import { TfIdfEmbedder } from "./embedder/tfidfEmbedder.js";
import { loadKnowledgeSources } from "./sources/loadKnowledgeSources.js";
import type { KnowledgeIndex, KnowledgeIndexMetadata } from "./types.js";

export interface BuildKnowledgeIndexOptions {
  indexPath?: string;
  knowledgeDir?: string;
  includePlaywrightReport?: boolean;
  reportPath?: string;
}

export async function buildKnowledgeIndex(
  options: BuildKnowledgeIndexOptions = {}
): Promise<KnowledgeIndex> {
  const config = getRagConfig();
  const documents = await loadKnowledgeSources({
    knowledgeDir: options.knowledgeDir ?? config.knowledgeSourcesDir,
    includePlaywrightReport: options.includePlaywrightReport,
    reportPath: options.reportPath,
  });

  const chunks = documents.flatMap((document) => chunkDocument(document));
  const embedder = new TfIdfEmbedder();
  await embedder.buildIndex(chunks.map((chunk) => chunk.content));

  const indexedChunks = await Promise.all(
    chunks.map(async (chunk) => ({
      ...chunk,
      embedding: await embedder.embed(chunk.content),
    }))
  );

  const index: KnowledgeIndex = {
    version: 1,
    model: embedder.model,
    generatedAt: new Date().toISOString(),
    chunkCount: indexedChunks.length,
    vocabulary: embedder.getVocabulary(),
    idf: embedder.getIdf(),
    chunks: indexedChunks,
  };

  const indexPath = resolveProjectPath(
    options.indexPath ?? config.knowledgeIndexPath
  );
  await mkdir(path.dirname(indexPath), { recursive: true });
  await writeFile(indexPath, JSON.stringify(index, null, 2), "utf-8");

  return index;
}

export function getKnowledgeIndexMetadata(
  index: KnowledgeIndex
): KnowledgeIndexMetadata {
  const sources = [...new Set(index.chunks.map((chunk) => chunk.source))].sort();
  const sourceTypes = [
    ...new Set(index.chunks.map((chunk) => chunk.sourceType)),
  ].sort();

  return {
    version: 1,
    model: index.model,
    generatedAt: index.generatedAt,
    chunkCount: index.chunkCount,
    sources,
    sourceTypes,
  };
}

export async function ensureKnowledgeIndex(
  indexPath = DEFAULT_KNOWLEDGE_INDEX_PATH
): Promise<KnowledgeIndex> {
  try {
    return await loadKnowledgeIndex(indexPath);
  } catch {
    return buildKnowledgeIndex({ indexPath });
  }
}

export async function loadKnowledgeIndex(
  indexPath = DEFAULT_KNOWLEDGE_INDEX_PATH
): Promise<KnowledgeIndex> {
  const { readFile } = await import("node:fs/promises");
  const absolutePath = resolveProjectPath(indexPath);
  const raw = await readFile(absolutePath, "utf-8");
  const index = JSON.parse(raw) as KnowledgeIndex;

  if (index.version !== 1 || !Array.isArray(index.chunks)) {
    throw new Error(`Invalid knowledge index at ${absolutePath}`);
  }

  return index;
}
