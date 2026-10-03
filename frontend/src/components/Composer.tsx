import { ArrowUp } from "lucide-react";

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled: boolean;
}

export function Composer({ value, onChange, onSend, disabled }: Props) {
  const canSend = value.trim() !== "" && !disabled;

  // Enter sends, Shift+Enter adds a new line. isComposing skips Enter while
  // an input method (e.g. Bangla/Japanese keyboard) is still picking a word.
  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (canSend) onSend();
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSend) onSend();
      }}
      className="flex items-end gap-2 rounded-[28px] bg-bubble p-2 pl-5 shadow-[0_1px_6px_rgba(0,0,0,0.08)] focus-within:shadow-[0_2px_12px_rgba(0,0,0,0.14)]"
    >
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        rows={1}
        autoFocus
        placeholder="Ask anything"
        aria-label="Message"
        className="max-h-48 flex-1 resize-none border-0 bg-transparent py-2 leading-6 placeholder:text-muted field-sizing-content"
      />
      <button
        type="submit"
        disabled={!canSend}
        aria-label="Send message"
        title="Send (Enter)"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-button text-button-ink disabled:opacity-30"
      >
        <ArrowUp size={18} strokeWidth={2.5} />
      </button>
    </form>
  );
}
