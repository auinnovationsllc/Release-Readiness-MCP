export interface Embedder {
  readonly model: string;
  buildIndex(documents: string[]): Promise<void>;
  embed(text: string): Promise<number[]>;
}
