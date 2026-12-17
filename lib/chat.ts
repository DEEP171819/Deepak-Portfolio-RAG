import { generateAnswer } from "./llm";
import { buildUserPrompt } from "./prompt";
import { retrieve } from "./retrieval";
import type { ScoredChunk } from "./vector-store";

export const NO_INFO_ANSWER =
  "I don't have information about that in Deepak's portfolio documents. I can answer questions about his background, skills and projects.";

export type Source = {
  source: string;
  section: string;
  score: number;
};

export type ChatResult = {
  answer: string;
  sources: Source[];
};

// One source entry per file + section. Chunks arrive best-first, so the
// first one seen for a section has its best score.
function toSources(chunks: ScoredChunk[]): Source[] {
  const bySection = new Map<string, Source>();
  for (const chunk of chunks) {
    const key = `${chunk.source}#${chunk.section}`;
    if (!bySection.has(key)) {
      bySection.set(key, {
        source: chunk.source,
        section: chunk.section,
        score: Math.round(chunk.score * 100) / 100,
      });
    }
  }
  return [...bySection.values()];
}

export async function answerQuestion(question: string): Promise<ChatResult> {
  const { relevant } = await retrieve(question);

  // Nothing close enough: skip the LLM entirely instead of asking it to guess.
  if (relevant.length === 0) {
    return { answer: NO_INFO_ANSWER, sources: [] };
  }

  const result = await generateAnswer(buildUserPrompt(question, relevant));

  // If the model says the context didn't answer the question, citing sources would be misleading.
  return {
    answer: result.answer,
    sources: result.answerable ? toSources(relevant) : [],
  };
}
