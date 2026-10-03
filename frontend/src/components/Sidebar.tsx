import { SquarePen } from "lucide-react";
import { siGithub, siGmail, siGooglecalendar, type SimpleIcon } from "simple-icons";

// Real brand logos and colors, from the simple-icons package.
const SERVICES = [
  { name: "GitHub", note: "Read only", logo: siGithub },
  { name: "Gmail", note: "Sends need approval", logo: siGmail },
  { name: "Google Calendar", note: "Events need approval", logo: siGooglecalendar },
];

function BrandLogo({ logo }: { logo: SimpleIcon }) {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill={`#${logo.hex}`} role="img" aria-label={logo.title}>
      <path d={logo.path} />
    </svg>
  );
}

interface Props {
  online: boolean | null;
  sessionTokens: number;
  onNewChat: () => void;
  disabled: boolean;
}

export function Sidebar({ online, sessionTokens, onNewChat, disabled }: Props) {
  const status = online === null ? "Connecting…" : online ? "Connected" : "Server offline";
  const dot = online === null ? "bg-muted" : online ? "bg-ok" : "bg-danger";

  return (
    <aside className="hidden w-64 shrink-0 flex-col bg-sidebar p-3 md:flex">
      <div className="px-2 py-2 text-lg font-semibold">one_place</div>

      <button
        onClick={onNewChat}
        disabled={disabled}
        className="mt-2 flex items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-hover disabled:opacity-50"
      >
        <SquarePen size={16} />
        New chat
      </button>

      <div className="mt-6 text-sm">
        <p className="mb-2 px-2 text-muted">Connected services</p>
        <ul className="space-y-1">
          {SERVICES.map(({ name, note, logo }) => (
            <li
              key={name}
              className={`flex items-center gap-3 rounded-lg bg-hover px-2 py-2 ${online ? "" : "opacity-50"}`}
            >
              {/* White tile so the dark GitHub logo stays visible in dark mode */}
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white ring-1 ring-black/5">
                <BrandLogo logo={logo} />
              </span>
              <span>
                {name}
                <span className="block text-xs text-muted">{note}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto space-y-1 px-2 py-2 text-sm text-muted">
        <p className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${dot}`} />
          {status}
        </p>
        <p>{sessionTokens.toLocaleString()} tokens used in this chat</p>
      </div>
    </aside>
  );
}
