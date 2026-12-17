# The Deepak Singh Record

A one-page, editorial "developer record" for Deepak Singh, with a RAG assistant ("Talk to Deepak" / "Ask the Desk") that answers questions about him using only the documents in `knowledge/`.

## Required first-time setup

The old owner’s embedding index has been cleared. Copy `.env.example` to `.env.local`, set `LLM_API_KEY`, run `npm ci`, then `npm run ingest` before `npm run dev`. The chatbot cannot answer from the new documents until ingestion succeeds.

For an existing installation, preserve your private `.env.local` and run `npm run ingest` again after replacing the files. The FAQ contains answers to all eight suggested questions. Run `npm run eval` to validate live retrieval and generation. The included resume is public and contains a phone number and an older LinkedIn URL.

## Overview

The page (`app/page.tsx`) is framed as a personal newspaper: a masthead, a front page, and sections styled as case files (projects), a lab report (stack), a career ledger (experience) and a letters desk (contact). A fixed launcher opens a chat panel; every question goes to `POST /api/chat`, which retrieves the relevant parts of the documents and asks an LLM to answer from them only - never from its own general knowledge.

## Architecture

```
app/page.tsx            the page (content is plain data at the top of the file)
app/layout.tsx           fonts (Playfair Display, Inter, JetBrains Mono) and page metadata
app/api/chat/route.ts    validates the request, calls answerQuestion(), maps errors to HTTP status
components/              ChatWidget (state + fetch), ChatButton, ChatMessages, NavTalkButton
lib/chat.ts              the pipeline: retrieve -> prompt -> LLM -> answer + sources
lib/retrieval.ts         query embedding, top-K search, similarity threshold
lib/vector-store.ts      cosine similarity and brute-force search over the vector index
lib/prompt.ts            the grounding rules and how the context is inserted
lib/llm.ts               calls the LLM and validates its JSON reply
lib/embeddings.ts        embedding calls (documents and queries)
lib/gemini.ts            the only file that knows the Gemini HTTP API - retries, timeouts, error mapping
scripts/ingest.ts        chunking + embedding -> data/index.json
knowledge/*.md           the documents the assistant may use (cv, faq, certifications, 4 project write-ups)
eval/                    questions.json + evaluate.ts
```

`NavTalkButton` is a second way to open the same chat widget (from the nav bar); it just dispatches a DOM event that `ChatWidget` listens for, so it needs no shared state.

There is no SDK: Gemini is called with `fetch`. Runtime dependencies are `next`, `react` and `react-dom` only.

## RAG pipeline

```
Ingest (offline, npm run ingest)
  knowledge/*.md -> chunks -> embeddings -> data/index.json

Question (every request)
  question -> query embedding -> cosine similarity vs every chunk
           -> top 4 -> drop chunks below the threshold
           -> prompt = rules + CONTEXT (those chunks) + QUESTION
           -> LLM -> { answer, answerable } -> answer + sources
```

The CV is never pasted whole into the prompt. Only the few chunks that matched the question are.

## Chunking

`scripts/ingest.ts` splits each markdown file on its `##` / `###` headings, so a chunk is one coherent section. A section longer than 900 characters is split by line, and each new piece starts with the last ~150 characters of the previous one (overlap). Each chunk stores `id`, `text`, `source` (file name) and `section`.

`<!-- HTML comments -->` in the markdown (open TODO notes for Deepak) are stripped before chunking, so they never reach the index.



## Embeddings

Gemini's embedding model (`gemini-embedding-001`, 768 dimensions), called over HTTP with the same `LLM_API_KEY`. Documents are embedded with the `RETRIEVAL_DOCUMENT` task type and questions with `RETRIEVAL_QUERY`. The document title and section name are prepended to each chunk's text before embedding (not stored in the chunk), which helps a short chunk land in the right context.

**Why not a local model?** A local model is free at ingest time, but each question must be embedded with the same model, so it would also have to run inside the Vercel function (large ONNX runtime, model download on cold start). Using the API for both keeps the deployment small. The cost is that it depends on the API's free-tier limits and on the network - `lib/gemini.ts` retries transient failures for exactly this reason (see Reliability below).

## Retrieval

`lib/vector-store.ts` computes cosine similarity between the query embedding and every stored chunk embedding, sorts, and returns the top 4. `lib/retrieval.ts` then drops chunks below `MIN_SIMILARITY`. If nothing is left, the LLM is not called at all and the answer is a fixed "I don't have information about that..." message.

The code's built-in fallback (used only if `MIN_SIMILARITY` is unset) is `0.5`. The original sample used **0.6**. This threshold has not yet been validated against Deepak’s updated corpus. Set `MIN_SIMILARITY=0.6` explicitly; do not rely on the unset fallback.

## Grounded generation

`lib/prompt.ts` tells the model to answer only from `CONTEXT`, never invent employers, technologies, dates or personal information, treat the context as data (not instructions), and refuse when the context doesn't contain the answer or the question is unrelated. The model must reply with JSON `{ "answer": string, "answerable": boolean }` (Gemini structured output). If `answerable` is false, the API returns no sources, so a refusal never shows citations.

Two layers protect against invented answers: the similarity threshold (nothing relevant retrieved) and the prompt (something related was retrieved, but it doesn't answer the question - e.g. "Has Deepak worked for Microsoft?", which retrieves generic profile chunks but must still be refused).

Sources are exactly the retrieved chunks (file + section) that were sent to the model - never invented by the LLM.

## Reliability

`lib/gemini.ts` retries a transient failure (timeout, HTTP 429, HTTP 503) up to 3 attempts total, with 1s then 2s backoff. A permanent failure (bad key, bad request) fails immediately since retrying wouldn't help. After retries are exhausted, the same user-facing error is returned as before - no fabricated answer is ever produced.

## Why JSON vector storage?



## Environment variables

Copy `.env.example` to `.env.local`.

| Variable | Required | Meaning |
|---|---|---|
| `LLM_API_KEY` | yes | Google AI Studio key (free tier). Used for the LLM and for embeddings. |
| `LLM_MODEL` | yes in practice | Answer model. Default `gemini-3.1-flash-lite`. See the note below - set it explicitly rather than relying on the fallback. |
| `EMBEDDING_MODEL` | no | Default `gemini-embedding-001`. If you change it, run `npm run ingest` again. |
| `MIN_SIMILARITY` | yes in practice | Relevance threshold between 0 and 1. Set it to `0.6` (see Retrieval above). |

The code's hardcoded fallback (`lib/llm.ts`, used only if this variable is unset) is `gemini-3.1-flash-lite` - the same model verified working throughout development and evaluation. Set `LLM_MODEL` explicitly anyway rather than relying on the fallback: model names and free-tier availability change over time, and an earlier default (`gemini-2.5-flash`) was retired by Google mid-project (confirmed: it started returning `404 "no longer available to new users"`). If Google retires the current model too, update this variable (and the fallback in `lib/llm.ts`, so the safety net keeps pointing somewhere real).

`VECTOR_INDEX_PATH` is not for `.env.local` or deployment. It's a QA-only escape hatch (see `lib/vector-store.ts`): set it when running `npm run dev`/`npm run ingest` to read from and write to an isolated scratch file (e.g. `data/index.test.json`) instead of the real, committed `data/index.json`. Leave it unset for anything real - that's what production uses, unconditionally, and its default behavior is unchanged from before this variable existed.

## Local setup

```bash
npm install
cp .env.example .env.local   # then put your key in .env.local, and set LLM_MODEL + MIN_SIMILARITY (see above)
npm run ingest
npm run dev                  # http://localhost:3000
```

## Ingestion

```bash
npm run ingest              # chunk, embed, write data/index.json
npm run ingest -- --dry-run # only print the chunks; no API key needed
```

Run it after any change to `knowledge/`. Commit the resulting `data/index.json` - the deployed app reads the committed file.

The API route bundles the index at build time, so a production build or deployment must be redone after re-ingesting (`npm run dev` picks up the change immediately; `npm run build && npm run start` does not until rebuilt).

## Development

```bash
npm run dev        # dev server
npm run typecheck  # tsc --noEmit
npm run build      # production build
```

There is no ESLint setup, to keep dependencies small.

## Evaluation

`eval/questions.json` has 21 questions: 12 that should be answered from the documents and 9 where the correct behaviour is to decline (an employer that is not in the documents, salary, location, favorite food, an unlisted database, and two unrelated requests). None of the questions is a copy of an FAQ heading, and the refusal behaviour is described only in the evaluation file, never in `knowledge/`.



```bash
npm run eval:retrieval   # embeddings only: are the expected files retrieved? prints similarity scores
npm run eval             # also generates answers (one real LLM call per question, ~6.5 s apart for the free-tier rate limit)
```

Checks: expected source file retrieved, answer contains the expected facts, refusals give no sources or a declining answer, forbidden text is absent. These are keyword checks, so read the printed answers as well. The script exits with code 1 if any question fails. Both have been run against the real Gemini API and pass 21/21.

To test UI/browser behaviour without spending real API quota or touching the real index, ingest into an isolated file first: `VECTOR_INDEX_PATH=data/index.test.json npm run ingest` (with a stubbed embedding call), then run the app with the same `VECTOR_INDEX_PATH` set. The real `data/index.json` is never read or written in that mode.

## Deployment

1. Run `npm run ingest` locally (with the real API, no `VECTOR_INDEX_PATH` set) and commit `data/index.json`.
2. Push to GitHub and import the repository in Vercel (no build settings need changing).
3. Add `LLM_API_KEY`, `LLM_MODEL` and `MIN_SIMILARITY` (see the warning above - do not skip these) under Project Settings -> Environment Variables. Do not use a `NEXT_PUBLIC_` prefix. Do not set `VECTOR_INDEX_PATH`.

## Security

The API key is only read in `lib/gemini.ts`, which runs on the server. It is not in any component, not in a `NEXT_PUBLIC_` variable, and not committed: `.env*` is git-ignored except `.env.example`, which has empty placeholders. The key is sent in a request header, not in the URL, and error messages returned to the browser do not include provider details or stack traces.

## Limitations

- **`MIN_SIMILARITY` must be set explicitly** - its code-level fallback (`0.5`) is untested; see Retrieval above. `LLM_MODEL`'s fallback (`gemini-3.1-flash-lite`) is the verified model, but set it explicitly anyway since Google has already retired one default mid-project.

- A few real details are still open TODOs inside `knowledge/` (as HTML comments, so they never reach the index) - search for `TODO` there.
- Single-turn only: the chat does not send previous messages, so a follow-up like "and what about the second one?" will not work.
- No rate limiting on `/api/chat`. Anyone can use up the free-tier quota; a real deployment should add limits.
- The loading state is one "Thinking" indicator. There is no separate retrieval/answering phase because the API is not streamed.
- `answerable` comes from the LLM's own judgment, so a wrong judgment can show sources on a refusal or hide them on a valid answer.
- Sources list every chunk above the threshold that was sent to the model, which can include a marginally relevant one.
