import { resolveProjectPath } from "../utils/paths.js";

export const DEFAULT_KNOWLEDGE_INDEX_PATH = "resources/knowledge-index.json";
export const DEFAULT_KNOWLEDGE_SOURCES_DIR = "resources/knowledge";

export interface RagConfig {
  knowledgeIndexPath: string;
  knowledgeSourcesDir: string;
  searchDefaultLimit: number;
}

export function getRagConfig(): RagConfig {
  const searchDefaultLimit = Number.parseInt(
    process.env.RAG_SEARCH_DEFAULT_LIMIT ?? "3",
    10
  );

  return {
    knowledgeIndexPath:
      process.env.KNOWLEDGE_INDEX_PATH ?? DEFAULT_KNOWLEDGE_INDEX_PATH,
    knowledgeSourcesDir:
      process.env.KNOWLEDGE_SOURCES_DIR ?? DEFAULT_KNOWLEDGE_SOURCES_DIR,
    searchDefaultLimit: Number.isFinite(searchDefaultLimit)
      ? Math.min(Math.max(searchDefaultLimit, 1), 10)
      : 3,
  };
}

export function resolveKnowledgeIndexPath(indexPath?: string): string {
  return resolveProjectPath(indexPath ?? getRagConfig().knowledgeIndexPath);
}
