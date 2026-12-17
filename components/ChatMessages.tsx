import { useEffect, useRef } from "react";
import type { Message } from "./ChatWidget";

const SUGGESTIONS = [
  "How does ChatWithPDF use RAG?",
  "How does Resumely-ATS use AI?",
  "What certifications has Deepak earned?",
  "What is Deepak's educational background?",
  "What did Deepak do during DevOps training?",
  "What does DeployFlow automate?",
  "How does Hiring Lens rank resumes?",
  "What are Deepak's achievements?"
];

type Props = {
  messages: Message[];
  loading: boolean;
  error: string | null;
  onAsk: (question: string) => void;
  onRetry: () => void;
};

export default function ChatMessages({ messages, loading, error, onAsk, onRetry }: Props) {
  const logRef = useRef<HTMLDivElement>(null);

  // Keep the newest message in view.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, loading, error]);

  const isEmpty = messages.length === 0;

  return (
    <div className="chat-log" ref={logRef} role="log" aria-live="polite" aria-label="Conversation">
      {isEmpty && (
        <div className="chat-empty">
          <p>
            Ask the desk about my background, skills or projects. Answers come only from what is
            on file, and I&apos;ll say so when the record doesn&apos;t have it.
          </p>
          <ul className="suggestions">
            {SUGGESTIONS.map((question) => (
              <li key={question}>
                <button type="button" onClick={() => onAsk(question)} disabled={loading}>
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {messages.map((message, i) => (
        <div key={i} className={`msg msg-${message.role}`}>
          <span className="msg-label">{message.role === "user" ? "You" : "Deepak"}</span>
          <p>{message.text}</p>
          {message.sources && message.sources.length > 0 && (
            <div className="msg-sources">
              <span className="msg-sources-label">Sources on File</span>
              <div className="msg-sources-list">
                {message.sources.map((s) => (
                  <span key={`${s.source}-${s.section}`}>
                    {s.source} &middot; {s.section}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}

      {loading && (
        <div className="msg msg-assistant msg-thinking" role="status">
          <span className="dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span>Thinking</span>
        </div>
      )}

      {error && (
        <div className="chat-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={onRetry} disabled={loading}>
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
