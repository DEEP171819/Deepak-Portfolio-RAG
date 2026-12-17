import { ChatError } from "./gemini";
import { getEmbeddingModel, embedQuery } from "./embeddings";
import { index, searchIndex, type ScoredChunk } from "./vector-store";

const TOP_K = 4;

// Chunks scoring below this are treated as unrelated and never reach the LLM.
// This default has NOT been tuned on real scores yet: run `npm run eval:retrieval`
// to see the scores, then adjust it here or with MIN_SIMILARITY.
const DEFAULT_MIN_SIMILARITY = 0.5;

export function getMinSimilarity(): number {
  const fromEnv = Number(process.env.MIN_SIMILARITY);
  return fromEnv > 0 && fromEnv < 1 ? fromEnv : DEFAULT_MIN_SIMILARITY;
}

// Returns the closest chunks (best first) plus everything we scored, so the
// caller can decide whether anything was relevant enough.
export async function retrieve(question: string) {
  if (index.chunks.length === 0) {
    throw new ChatError("The knowledge index is empty. Run `npm run ingest` first.", 500);
  }
  if (index.model !== getEmbeddingModel()) {
    throw new ChatError(
      `The index was built with "${index.model}" but EMBEDDING_MODEL is "${getEmbeddingModel()}". Run \`npm run ingest\` again.`,
      500
    );
  }

  const queryEmbedding = await embedQuery(question);
  const closest = searchIndex(queryEmbedding, TOP_K);
  const relevant = closest.filter((chunk) => chunk.score >= getMinSimilarity());

  return { closest, relevant };
}
