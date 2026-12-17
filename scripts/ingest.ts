// Rebuilds data/index.json from the markdown files in knowledge/.
//   npm run ingest              chunk + embed + write the index (needs LLM_API_KEY)
//   npm run ingest -- --dry-run just show the chunks, no API calls
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { DIMENSIONS, embedDocuments, getEmbeddingModel } from "../lib/embeddings";
import type { Chunk, VectorIndex } from "../lib/vector-store";

loadEnvConfig(process.cwd());

const KNOWLEDGE_DIR = path.join(process.cwd(), "knowledge");
// VECTOR_INDEX_PATH (see lib/vector-store.ts) redirects this too, so a QA
// ingest run (e.g. with fake embeddings) writes only to an isolated scratch
// file and can never overwrite the real, committed data/index.json.
const INDEX_PATH = process.env.VECTOR_INDEX_PATH
  ? path.resolve(process.cwd(), process.env.VECTOR_INDEX_PATH)
  : path.join(process.cwd(), "data", "index.json");

// Most sections are shorter than this and become one chunk each.
// Longer ones are split, and each piece repeats the end of the previous one
// so a sentence cut at the boundary is still seen whole in one of the chunks.
const MAX_CHARS = 900;
const OVERLAP_CHARS = 150;

type Section = { title: string; section: string; body: string };

// Splits a markdown file on its "##" and "###" headings.
function splitIntoSections(markdown: string): Section[] {
  // HTML comments hold my TODO notes and must not end up in the index.
  const cleaned = markdown.replace(/<!--[\s\S]*?-->/g, "");

  const sections: Section[] = [];
  let title = "";
  let heading2 = "";
  let heading3 = "";
  let lines: string[] = [];

  function saveSection() {
    const body = lines.join("\n").trim();
    if (body) {
      const section = heading3 ? `${heading2} > ${heading3}` : heading2 || title;
      sections.push({ title, section, body });
    }
    lines = [];
  }

  for (const line of cleaned.split(/\r?\n/)) {
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (!heading) {
      lines.push(line);
      continue;
    }
    saveSection();
    const [, hashes, text] = heading;
    if (hashes.length === 1) {
      title = text.trim();
    } else if (hashes.length === 2) {
      heading2 = text.trim();
      heading3 = "";
    } else {
      heading3 = text.trim();
    }
  }
  saveSection();

  return sections;
}

function splitLongText(text: string): string[] {
  if (text.length <= MAX_CHARS) return [text];

  // Work with lines (paragraphs / list items); split a very long line by sentence.
  const pieces = text
    .split("\n")
    .flatMap((line) => (line.length > MAX_CHARS ? line.split(/(?<=[.!?])\s+/) : [line]));

  const parts: string[] = [];
  let current = "";

  for (const piece of pieces) {
    if (current && current.length + piece.length + 1 > MAX_CHARS) {
      parts.push(current);
      // Start the next part with the tail of the previous one, cut at a word boundary.
      const tail = current.slice(-OVERLAP_CHARS);
      current = tail.slice(tail.indexOf(" ") + 1) + "\n" + piece;
    } else {
      current = current ? current + "\n" + piece : piece;
    }
  }
  if (current) parts.push(current);

  return parts;
}

async function loadChunks(): Promise<(Omit<Chunk, "embedding"> & { embedText: string })[]> {
  const files = (await readdir(KNOWLEDGE_DIR)).filter((file) => file.endsWith(".md")).sort();
  const chunks = [];

  for (const file of files) {
    const markdown = await readFile(path.join(KNOWLEDGE_DIR, file), "utf8");
    let position = 0;

    for (const { title, section, body } of splitIntoSections(markdown)) {
      for (const text of splitLongText(body)) {
        chunks.push({
          id: `${file}#${position++}`,
          text,
          source: file,
          section,
          // The document title and section name help the embedding place a short
          // chunk (e.g. "Yes. He used it in...") in the right context.
          embedText: `${title} - ${section}\n${text}`,
        });
      }
    }
  }

  return chunks;
}

async function main() {
  const chunkData = await loadChunks();
  if (chunkData.length === 0) {
    throw new Error("No chunks found. Is the knowledge/ folder empty?");
  }

  const sizes = chunkData.map((chunk) => chunk.text.length);
  console.log(
    `${chunkData.length} chunks from knowledge/ (chars: min ${Math.min(...sizes)}, max ${Math.max(...sizes)}, avg ${Math.round(sizes.reduce((a, b) => a + b, 0) / sizes.length)})`
  );

  if (process.argv.includes("--dry-run")) {
    for (const chunk of chunkData) {
      console.log(`\n--- ${chunk.id} | ${chunk.section} | ${chunk.text.length} chars\n${chunk.text}`);
    }
    return;
  }

  console.log(`Embedding with ${getEmbeddingModel()}...`);
  const vectors = await embedDocuments(chunkData.map((chunk) => chunk.embedText));
  if (vectors.length !== chunkData.length) {
    throw new Error(`Expected ${chunkData.length} embeddings but got ${vectors.length}`);
  }

  const chunks: Chunk[] = chunkData.map(({ embedText, ...chunk }, i) => ({
    ...chunk,
    // 6 decimals is plenty for cosine similarity and keeps the file smaller.
    embedding: vectors[i].map((value) => Number(value.toFixed(6))),
  }));

  const index: VectorIndex = {
    model: getEmbeddingModel(),
    dimensions: DIMENSIONS,
    createdAt: new Date().toISOString(),
    chunks,
  };
  await writeFile(INDEX_PATH, JSON.stringify(index));
  console.log(`Wrote ${chunks.length} chunks to ${path.relative(process.cwd(), INDEX_PATH)}`);
}

main().catch((error) => {
  console.error("Ingest failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
