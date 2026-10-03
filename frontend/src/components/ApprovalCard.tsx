import { Calendar, Mail } from "lucide-react";
import { Item } from "../types";

type ApprovalItem = Extract<Item, { kind: "approval" }>;

interface Props {
  item: ApprovalItem;
  onDecide: (approved: boolean) => void;
}

// Wording per action, so every button and outcome uses the same verb.
const COPY: Record<string, { title: string; yes: string; no: string; done: string; skipped: string }> = {
  "SEND EMAIL": {
    title: "Send this email?",
    yes: "Send email",
    no: "Don't send",
    done: "Email sent",
    skipped: "Not sent",
  },
  "CREATE CALENDAR EVENT": {
    title: "Add this event to your calendar?",
    yes: "Add event",
    no: "Don't add",
    done: "Event added",
    skipped: "Not added",
  },
};

const FALLBACK = { title: "Allow this action?", yes: "Allow", no: "Don't allow", done: "Done", skipped: "Skipped" };

function formatWhen(start?: string, end?: string) {
  const s = start ? new Date(start) : null;
  const e = end ? new Date(end) : null;
  if (!s || isNaN(s.getTime())) return [start, end].filter(Boolean).join(" to ");
  const day = s.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const time = (d: Date) => d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return e && !isNaN(e.getTime()) ? `${day}, ${time(s)} to ${time(e)}` : `${day}, ${time(s)}`;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-2">
      <span className="w-16 shrink-0 text-muted">{label}</span>
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

function Details({ action, preview }: { action: string; preview: Record<string, string> }) {
  if (action === "SEND EMAIL") {
    return (
      <>
        <div className="divide-y divide-line border-b border-line text-sm">
          <Row label="To">{preview.to}</Row>
          <Row label="Subject">{preview.subject}</Row>
        </div>
        <p className="max-h-64 overflow-y-auto whitespace-pre-wrap py-3 text-sm leading-relaxed">
          {preview.body}
        </p>
      </>
    );
  }
  if (action === "CREATE CALENDAR EVENT") {
    return (
      <div className="divide-y divide-line text-sm">
        <Row label="Title">{preview.title}</Row>
        <Row label="When">{formatWhen(preview.start, preview.end)}</Row>
      </div>
    );
  }
  return (
    <div className="divide-y divide-line text-sm">
      {Object.entries(preview).map(([k, v]) => (
        <Row key={k} label={k}>{String(v)}</Row>
      ))}
    </div>
  );
}

// Turns "Event created: https://..." into a clickable link.
function Outcome({ text }: { text?: string }) {
  if (!text) return null;
  const url = text.match(/https?:\/\/\S+/)?.[0];
  if (!url) return <p className="text-sm text-muted">{text}</p>;
  return (
    <p className="text-sm text-muted">
      <a href={url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
        Open in Google Calendar
      </a>
    </p>
  );
}

export function ApprovalCard({ item, onDecide }: Props) {
  const { action, preview } = item.pending;
  const copy = COPY[action] ?? FALLBACK;
  const Icon = action === "CREATE CALENDAR EVENT" ? Calendar : Mail;
  const open = item.status === "waiting" || item.status === "working";

  return (
    <div className="rounded-2xl border border-line">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3 font-medium">
        <Icon size={16} className="text-muted" />
        {copy.title}
      </div>

      <div className="px-4">
        <Details action={action} preview={preview} />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-4 py-3">
        {open ? (
          <>
            <button
              onClick={() => onDecide(false)}
              disabled={item.status === "working"}
              className="rounded-full border border-line px-4 py-1.5 text-sm hover:bg-hover disabled:opacity-50"
            >
              {copy.no}
            </button>
            <button
              onClick={() => onDecide(true)}
              disabled={item.status === "working"}
              className="rounded-full bg-button px-4 py-1.5 text-sm font-medium text-button-ink hover:opacity-85 disabled:opacity-50"
            >
              {item.status === "working" ? "Working…" : copy.yes}
            </button>
          </>
        ) : (
          <div className="mr-auto flex flex-col gap-0.5">
            <p className={`text-sm font-medium ${item.status === "approved" ? "text-ok" : item.status === "failed" ? "text-danger" : "text-muted"}`}>
              {item.status === "approved" ? copy.done : item.status === "declined" ? copy.skipped : "Something went wrong"}
            </p>
            {item.status !== "declined" && <Outcome text={item.result} />}
          </div>
        )}
      </div>
    </div>
  );
}
