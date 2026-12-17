// The only place that knows how to talk to the Gemini HTTP API.
// To switch provider, replace this file plus llm.ts and embeddings.ts.

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
const TIMEOUT_MS = 20_000;

// A transient failure (timeout, rate limit, temporary overload) is retried;
// anything else (bad key, bad request) fails immediately since retrying won't help.
const MAX_ATTEMPTS = 3;
const RETRY_BASE_MS = 1000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// An error whose message is safe to show to the visitor.
export class ChatError extends Error {
  status: number;
  retryable: boolean;

  constructor(message: string, status: number, retryable = false) {
    super(message);
    this.status = status;
    this.retryable = retryable;
  }
}

export function getApiKey(): string {
  const key = process.env.LLM_API_KEY;
  if (!key) {
    throw new ChatError(
      "The assistant is not configured on the server (LLM_API_KEY is missing).",
      500
    );
  }
  return key;
}

async function attemptGemini(path: string, body: object, apiKey: string): Promise<any> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}/${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Sent as a header (not in the URL) so the key never ends up in logs.
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new ChatError("The AI service took too long to respond. Please try again.", 504, true);
    }
    console.error("Gemini request failed:", error);
    throw new ChatError("Could not reach the AI service. Please try again.", 502);
  }

  if (response.ok) {
    return response.json();
  }

  const details = await response.text();
  console.error(`Gemini returned ${response.status}:`, details.slice(0, 500));

  if (response.status === 429) {
    throw new ChatError(
      "The assistant is getting too many requests right now. Please try again in a minute.",
      429,
      true
    );
  }
  if (response.status === 503) {
    // Same message and status as the generic case below - only the retry behavior differs.
    throw new ChatError("The AI service returned an error. Please try again.", 502, true);
  }
  if (response.status === 400 || response.status === 401 || response.status === 403) {
    throw new ChatError(
      "The AI service rejected the request. The server's API key or model settings may be wrong.",
      502
    );
  }
  throw new ChatError("The AI service returned an error. Please try again.", 502);
}

export async function callGemini(path: string, body: object): Promise<any> {
  // Outside the loop, so a missing key is reported as such and not retried.
  const apiKey = getApiKey();

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await attemptGemini(path, body, apiKey);
    } catch (error) {
      const canRetry = error instanceof ChatError && error.retryable && attempt < MAX_ATTEMPTS;
      if (!canRetry) throw error;
      const delay = RETRY_BASE_MS * 2 ** (attempt - 1); // 1s, then 2s
      console.error(
        `Gemini attempt ${attempt}/${MAX_ATTEMPTS} failed (${(error as Error).message}), retrying in ${delay}ms`
      );
      await sleep(delay);
    }
  }
  // Unreachable: the loop always returns or throws before this point.
  throw new ChatError("The AI service returned an error. Please try again.", 502);
}
