type Props = {
  onClick: () => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
};

export default function ChatButton({ onClick, buttonRef }: Props) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className="chat-launcher"
      onClick={onClick}
      aria-haspopup="dialog"
    >
      <span className="chat-launcher-ask">Ask the Desk</span>
      <span className="chat-launcher-talk">
        Talk to Deepak <span className="chat-launcher-arrow" aria-hidden="true">&rarr;</span>
      </span>
    </button>
  );
}
