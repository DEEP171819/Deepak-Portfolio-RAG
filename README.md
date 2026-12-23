# Deepak Singh · Portfolio & RAG assistant

[Visit the portfolio](https://deepak-portfolio-rag.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/deepaksingh2005/)

Explore my projects, skills and experience through a newspaper-style portfolio, or open **Talk to Deepak** to ask a question. The assistant searches Markdown documents and returns an answer with the file names and sections it retrieved.

Try asking **“How does ChatWithPDF answer questions?”** or **“What tools did Deepak use during DevOps training?”** To test how the assistant handles missing information, ask about a detail that isn’t documented.

## How the assistant works

The app uses retrieval-augmented generation (RAG). It builds a search index before deployment, then retrieves a small set of passages for each question instead of sending the entire résumé to the model.

```mermaid
flowchart TD
  A[Markdown documents] --> B[Split by heading]
  B --> C[Gemini document embeddings]
  C --> D[JSON vector index]
  E[Question] --> F[Gemini query embedding]
  F --> G[Cosine similarity search]
  D --> G
  G --> H{Any relevant passages?}
  H -->|No| I[Decline without generation]
  H -->|Yes| J[Generate from retrieved context]
  J --> K[Return answer and sources or decline]
```

**Indexing.** The ingestion script strips HTML comments and splits Markdown at level-two and level-three headings. It divides sections longer than 900 characters along line boundaries, retaining about 150 characters of overlap. Each chunk keeps its text, ID, source file and section. The document title and section help contextualize the embedding.

**Retrieval.** Gemini produces 768-dimensional embeddings with separate task types for documents and queries. The search ranks chunks by cosine similarity, keeps the top four and drops matches below `MIN_SIMILARITY`. If none qualify, the application skips the generation call.

**Generation.** The prompt instructs Gemini to treat retrieved text as evidence, not instructions. The server validates the structured reply (`answer` and `answerable`) and returns no sources for a declined question. Sources identify passages supplied to the model, not proof that every claim is correct.

### Why a JSON index?

A small portfolio has a limited collection of documents that changes infrequently. A versioned JSON file keeps deployment simple and avoids a separate database service. The trade-off is that each search scores every chunk, and content updates require rebuilding the deployed index. For a larger collection, benchmark search latency before switching to a dedicated vector database.

## Run locally

Use a Node.js version compatible with Next.js 16, npm and a Gemini API key with access to both configured models. The app uses Next.js, React and TypeScript. Server-side code calls Gemini over HTTP using `fetch`.

```bash
git clone https://github.com/DEEP171819/Deepak-Portfolio-RAG.git
cd Deepak-Portfolio-RAG
npm ci
```

Copy `.env.example` to `.env.local` if you don’t already have one. Keep existing credentials private. Set these values in `.env.local`, adding `MIN_SIMILARITY` if missing:

```dotenv
LLM_API_KEY=your_gemini_api_key
LLM_MODEL=gemini-3.1-flash-lite
EMBEDDING_MODEL=gemini-embedding-001
MIN_SIMILARITY=0.6
```

Confirm model availability for your account. The threshold is a starting point, not a measured optimum. The documented fallback is `0.5` if unset. Rebuild the index whenever you change the embedding model or documents.

```bash
npm run ingest -- --dry-run
npm run ingest
npm run dev
```

The dry run previews chunks without an API key. The full ingestion sends document content to Gemini and writes `data/index.json`. Open [localhost:3000](http://localhost:3000) and try a question about a documented project.

## Code guide

| Path | Responsibility |
| --- | --- |
| `app/page.tsx`, `app/layout.tsx` | Portfolio content, typography and metadata |
| `components/` | Chat launcher, messages and client-side state |
| `app/api/chat/route.ts` | Validate `POST /api/chat` requests and map errors to HTTP responses |
| `lib/chat.ts`, `lib/prompt.ts` | Coordinate retrieval and generation; define grounding rules |
| `lib/retrieval.ts`, `lib/vector-store.ts` | Rank chunks and apply the similarity threshold |
| `lib/embeddings.ts`, `lib/llm.ts`, `lib/gemini.ts` | Embeddings, structured replies, timeouts and retries |
| `knowledge/`, `scripts/ingest.ts` | Source documents and index generation |
| `eval/questions.json`, `eval/evaluate.ts` | Evaluation cases and automated checks |

## Verify changes

| Command | What to check |
| --- | --- |
| `npm run typecheck` | TypeScript reports no errors. |
| `npm run eval:retrieval` | Expected source files appear among the matches. Inspect similarity scores before adjusting the threshold. |
| `npm run eval` | Answers contain expected facts and unsupported questions are declined. Read the output as well as the keyword checks. |
| `npm run build` | The production build succeeds with the updated index. |
| `npm run start` | Test the production build locally after building. |

Both evaluation commands use live API quota. The full evaluation also tests generation. If the assistant declines a documented question, inspect the chunk preview and retrieval scores before changing the prompt. For authentication errors, check the server environment and restart the development server.

## Deploy on Vercel

1. Review `knowledge/`, the downloadable résumé and generated index for personal information before publishing. The index includes readable text, not just vectors.
2. Run `npm run ingest` locally with `VECTOR_INDEX_PATH` unset. Review and commit the intended documents and `data/index.json`, never `.env.local`.
3. Import the repository into Vercel. Configure the server-side variables above under **Project Settings → Environment Variables**. Never prefix the API key with `NEXT_PUBLIC_`.
4. Deploy and test one supported question and one unsupported question. After any knowledge change, regenerate the index and redeploy because the production build bundles the index.

## Current limitations

- Each question is independent. Follow-ups need enough context to stand alone.
- The chat endpoint lacks application-level rate limiting. Add quota protection before promoting a public deployment widely.
- Queries and retrieved passages are sent to Gemini. Do not submit confidential information.
- The model can misjudge whether the retrieved documents answer a question. Review cited sections when accuracy matters.
