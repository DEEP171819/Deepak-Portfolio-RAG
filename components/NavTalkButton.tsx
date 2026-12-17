"use client";

// A second way to open the chat widget, alongside the fixed launcher.
// Purely presentational: it just dispatches an event that ChatWidget listens
// for, so it needs no state or prop wiring of its own.
export default function NavTalkButton() {
  return (
    <button type="button" className="nav-talk" onClick={() => window.dispatchEvent(new Event("punit:open-chat"))}>
      Talk to Deepak
    </button>
  );
}
