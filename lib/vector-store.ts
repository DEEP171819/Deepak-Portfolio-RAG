import { readFileSync } from "node:fs";
import path from "node:path";
import indexFile from "@/data/index.json";

export type Chunk = {
  id: string;
  text: string;
  source: string;
  section: string;
  embedding: number[];
};

export type VectorIndex = {
  model: string;
  dimensions: number;
  createdAt: string;
  chunks: Chunk[];
};

export type ScoredChunk = Omit<Chunk, "embedding"> & { score: number };

// Normally imported (not read with fs) so the bundler ships the file with
// the API route, and production always gets exactly this - unchanged from
// before. VECTOR_INDEX_PATH is a QA-only escape hatch: set it and UI tests
// can point at an isolated scratch index (e.g. a fake one for Playwright)
// without ever touching the real, committed data/index.json. It's read via
// fs only in that case, so this file is the only thing that needs the file
// to exist on disk, and only when someone deliberately sets the variable.
const overridePath = process.env.VECTOR_INDEX_PATH;
export const index: VectorIndex = overridePath
  ? JSON.parse(readFileSync(path.resolve(process.cwd(), overridePath), "utf8"))
  : (indexFile as VectorIndex);

// cos(a, b) = (a . b) / (|a| * |b|)  ->  1 = same direction, 0 = unrelated
export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Brute-force search: fine for a few dozen chunks.
export function searchIndex(queryEmbedding: number[], topK: number): ScoredChunk[] {
  return index.chunks
    .map(({ embedding, ...chunk }) => ({
      ...chunk,
      score: cosineSimilarity(queryEmbedding, embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
