export type KnowledgeSourceType =
  | "runbook"
  | "rca"
  | "qa-gates"
  | "release-history"
  | "playwright-failure";

export interface KnowledgeDocument {
  source: string;
  sourceType: KnowledgeSourceType;
  title: string;
  content: string;
  metadata?: {
    release?: string;
    testName?: string;
    tags?: string[];
  };
}

export interface KnowledgeChunk {
  id: string;
  source: string;
  sourceType: KnowledgeSourceType;
  title: string;
  content: string;
  metadata?: KnowledgeDocument["metadata"];
}

export interface IndexedKnowledgeChunk extends KnowledgeChunk {
  embedding: number[];
}

export interface KnowledgeSearchResult {
  chunk: KnowledgeChunk;
  score: number;
}

export interface KnowledgeIndex {
  version: 1;
  model: string;
  generatedAt: string;
  chunkCount: number;
  vocabulary: string[];
  idf: Record<string, number>;
  chunks: IndexedKnowledgeChunk[];
}

export interface KnowledgeIndexMetadata {
  version: 1;
  model: string;
  generatedAt: string;
  chunkCount: number;
  sources: string[];
  sourceTypes: KnowledgeSourceType[];
}
