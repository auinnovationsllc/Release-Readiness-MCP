import type { Embedder } from "./embedder.js";

const TOKEN_PATTERN = /[a-z0-9]+/gi;

/**
 * Local TF-IDF embedder — no API keys, deterministic, CI-friendly.
 * Vocabulary and IDF weights are built once during indexing.
 */
export class TfIdfEmbedder implements Embedder {
  readonly model = "local-tfidf-v1";

  private vocabulary: string[] = [];
  private idf: Record<string, number> = {};

  async buildIndex(documents: string[]): Promise<void> {
    const documentFrequency = new Map<string, number>();
    const tokenizedDocuments = documents.map((document) => tokenize(document));

    for (const tokens of tokenizedDocuments) {
      const uniqueTokens = new Set(tokens);
      for (const token of uniqueTokens) {
        documentFrequency.set(token, (documentFrequency.get(token) ?? 0) + 1);
      }
    }

    this.vocabulary = [...documentFrequency.keys()].sort();
    const documentCount = Math.max(documents.length, 1);

    this.idf = Object.fromEntries(
      this.vocabulary.map((token) => {
        const df = documentFrequency.get(token) ?? 0;
        return [token, Math.log((documentCount + 1) / (df + 1)) + 1];
      })
    );
  }

  async embed(text: string): Promise<number[]> {
    if (this.vocabulary.length === 0) {
      return [];
    }

    const tokens = tokenize(text);
    const termFrequency = new Map<string, number>();

    for (const token of tokens) {
      termFrequency.set(token, (termFrequency.get(token) ?? 0) + 1);
    }

    const maxTermCount = Math.max(...termFrequency.values(), 1);

    return this.vocabulary.map((token) => {
      const tf = (termFrequency.get(token) ?? 0) / maxTermCount;
      const weight = this.idf[token] ?? 1;
      return tf * weight;
    });
  }

  getVocabulary(): string[] {
    return [...this.vocabulary];
  }

  getIdf(): Record<string, number> {
    return { ...this.idf };
  }

  loadState(vocabulary: string[], idf: Record<string, number>): void {
    this.vocabulary = [...vocabulary];
    this.idf = { ...idf };
  }
}

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(TOKEN_PATTERN) ?? []).filter(
    (token) => token.length > 1
  );
}
