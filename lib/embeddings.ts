import { callGemini } from "./gemini";

// Read lazily so scripts can load .env.local before this is used.
export function getEmbeddingModel(): string {
  return process.env.EMBEDDING_MODEL || "gemini-embedding-001";
}

// 768 instead of the model's default 3072 keeps data/index.json small.
// Cosine similarity does not need the vectors to be pre-normalized.
export const DIMENSIONS = 768;

// The API accepts up to 100 texts per batch request.
const BATCH_SIZE = 100;

// Documents and questions use different task types so the model can
// place a short question close to the passages that answer it.
export async function embedDocuments(texts: string[]): Promise<number[][]> {
  const vectors: number[][] = [];

  for (let start = 0; start < texts.length; start += BATCH_SIZE) {
    const batch = texts.slice(start, start + BATCH_SIZE);
    const data = await callGemini(`models/${getEmbeddingModel()}:batchEmbedContents`, {
      requests: batch.map((text) => ({
        model: `models/${getEmbeddingModel()}`,
        content: { parts: [{ text }] },
        taskType: "RETRIEVAL_DOCUMENT",
        outputDimensionality: DIMENSIONS,
      })),
    });
    for (const item of data.embeddings) {
      vectors.push(item.values);
    }
  }

  return vectors;
}

export async function embedQuery(question: string): Promise<number[]> {
  const data = await callGemini(`models/${getEmbeddingModel()}:embedContent`, {
    model: `models/${getEmbeddingModel()}`,
    content: { parts: [{ text: question }] },
    taskType: "RETRIEVAL_QUERY",
    outputDimensionality: DIMENSIONS,
  });
  return data.embedding.values;
}
