// Runs the questions in eval/questions.json through the real pipeline.
//   npm run eval                 retrieval + generated answer (uses the LLM, ~1 call per question)
//   npm run eval:retrieval       retrieval only (embeddings only, no LLM calls)
import { readFile } from "node:fs/promises";
import path from "node:path";
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

type Question = {
  id: number;
  category: string;
  question: string;
  behavior: "answer" | "refuse";
  expectedSources?: string[];
  mustInclude?: string[];
  mustNotInclude?: string[];
  expectNoRelevantChunks?: boolean;
  notes?: string;
};

// Free-tier LLM limits are per minute, so leave a gap between questions.
const DELAY_MS = 6500;

// Phrases that show the answer is declining. This is a rough check, so read
// the printed answers too instead of trusting PASS blindly.
const REFUSAL_PATTERN =
  /(don't|do not|doesn't|does not|no) .*(information|mention|contain|list|confirm|include|evidence)|not enough information|not (listed|mentioned)|only answer|intended to answer/i;

// "a|b" means either word is accepted.
function includesText(answer: string, expected: string): boolean {
  const lower = answer.toLowerCase();
  return expected.split("|").some((option) => lower.includes(option.toLowerCase()));
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  // Imported after loadEnvConfig so the env vars are already set.
  const { retrieve, getMinSimilarity } = await import("../lib/retrieval");
  const { answerQuestion } = await import("../lib/chat");

  const retrievalOnly = process.argv.includes("--retrieval-only");
  const file = await readFile(path.join(process.cwd(), "eval", "questions.json"), "utf8");
  const questions: Question[] = JSON.parse(file);

  console.log(`MIN_SIMILARITY = ${getMinSimilarity()}${retrievalOnly ? " (retrieval only)" : ""}\n`);

  let passed = 0;

  for (const [i, q] of questions.entries()) {
    const failures: string[] = [];

    const { closest, relevant } = await retrieve(q.question);

    console.log(`#${q.id} [${q.category}] ${q.question}`);
    console.log(
      "  top chunks: " +
        closest.map((c) => `${c.source} (${c.section}) ${c.score.toFixed(2)}`).join(" | ")
    );
    console.log(`  above threshold: ${relevant.length} of ${closest.length}`);

    // Retrieval checks
    if (q.behavior === "answer" && q.expectedSources) {
      const found = relevant.some((chunk) => q.expectedSources!.includes(chunk.source));
      if (!found) failures.push(`retrieval: none of [${q.expectedSources.join(", ")}] was retrieved`);
    }
    if (q.expectNoRelevantChunks && relevant.length > 0) {
      failures.push("retrieval: expected nothing above the threshold");
    }

    // Generation checks
    if (!retrievalOnly) {
      const { answer, sources } = await answerQuestion(q.question);
      console.log(`  answer: ${answer}`);
      console.log(`  sources: ${sources.map((s) => s.source).join(", ") || "(none)"}`);

      if (q.behavior === "answer") {
        for (const expected of q.mustInclude ?? []) {
          if (!includesText(answer, expected)) failures.push(`answer is missing "${expected}"`);
        }
        if (sources.length === 0) failures.push("answer has no sources");
      } else if (sources.length > 0 && !REFUSAL_PATTERN.test(answer)) {
        failures.push("expected a refusal but the answer looks like a normal answer");
      }
      for (const forbidden of q.mustNotInclude ?? []) {
        if (answer.toLowerCase().includes(forbidden.toLowerCase())) {
          failures.push(`answer contains forbidden text "${forbidden}"`);
        }
      }

      if (i < questions.length - 1) await sleep(DELAY_MS);
    }

    if (failures.length === 0) {
      passed++;
      console.log("  PASS\n");
    } else {
      console.log("  FAIL\n    - " + failures.join("\n    - ") + "\n");
    }
  }

  console.log(`${passed}/${questions.length} passed`);
  if (passed < questions.length) process.exit(1);
}

main().catch((error) => {
  console.error("Evaluation failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
