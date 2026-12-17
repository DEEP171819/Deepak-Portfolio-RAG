"use client";

import { useEffect, useRef, useState } from "react";
import ChatButton from "./ChatButton";
import ChatMessages from "./ChatMessages";

export type Message = {
  role: "user" | "assistant";
  text: string;
  sources?: { source: string; section: string }[];
};

const MAX_LENGTH = 500;
const REQUEST_TIMEOUT_MS = 30_000;

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQuestion, setLastQuestion] = useState("");

  // State updates are async, so a fast double click could still get past
  // `loading`. The ref changes immediately and blocks the second request.
  const busyRef = useRef(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Move focus into the panel when it opens, and back to the launcher when it closes.
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (open) {
      inputRef.current?.focus();
    } else if (wasOpenRef.current) {
      launcherRef.current?.focus();
    }
    wasOpenRef.current = open;
  }, [open]);

  // Lets other parts of the page (e.g. the nav's "Talk to Deepak" button) open
  // this same widget without any prop wiring. Purely a second entry point -
  // it doesn't change how the widget behaves once open.
  useEffect(() => {
    const openFromElsewhere = () => setOpen(true);
    window.addEventListener("punit:open-chat", openFromElsewhere);
    return () => window.removeEventListener("punit:open-chat", openFromElsewhere);
  }, []);

  async function send(question: string, isRetry = false) {
    const text = question.trim();
    if (!text || busyRef.current) return;

    busyRef.current = true;
    setLoading(true);
    setError(null);
    setLastQuestion(text);
    if (!isRetry) {
      setMessages((current) => [...current, { role: "user", text }]);
      setInput("");
    }

    let response: Response;
    try {
      response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      const timedOut = err instanceof Error && err.name === "TimeoutError";
      setError(
        timedOut
          ? "The answer is taking too long. Please try again."
          : "Could not reach the server. Check your connection and try again."
      );
      busyRef.current = false;
      setLoading(false);
      return;
    }

    // The body is not JSON if something in front of the API (e.g. a proxy) failed.
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      setError(data?.error || "Something went wrong. Please try again.");
    } else if (typeof data?.answer !== "string") {
      setError("The server sent an unexpected response. Please try again.");
    } else {
      setMessages((current) => [
        ...current,
        { role: "assistant", text: data.answer, sources: data.sources ?? [] },
      ]);
    }

    busyRef.current = false;
    setLoading(false);
    inputRef.current?.focus();
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    send(input);
  }

  return (
    <>
      {!open && <ChatButton onClick={() => setOpen(true)} buttonRef={launcherRef} />}

      {open && (
        <section
          className="chat-panel"
          role="dialog"
          aria-label="Talk to Deepak"
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
        >
          <header className="chat-header">
            <div>
              <h2>The Deepak Desk</h2>
              <p>Live Query &middot; Answers come only from his portfolio documents.</p>
            </div>
            <button type="button" className="chat-close" onClick={() => setOpen(false)} aria-label="Close chat">
              <span aria-hidden="true">&times;</span>
            </button>
          </header>

          <ChatMessages
            messages={messages}
            loading={loading}
            error={error}
            onAsk={send}
            onRetry={() => send(lastQuestion, true)}
          />

          <form className="chat-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={MAX_LENGTH}
              placeholder="Ask about Deepak's work"
              aria-label="Your question"
              readOnly={loading}
              autoComplete="off"
            />
            <button type="submit" disabled={loading || !input.trim()}>
              {loading ? "Sending…" : "Send"}
            </button>
          </form>
        </section>
      )}
    </>
  );
}
