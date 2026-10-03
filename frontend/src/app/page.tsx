"use client";

import { useEffect, useRef, useState } from "react";
import { SquarePen } from "lucide-react";
import { ApprovalCard } from "../components/ApprovalCard";
import { ChatMessage } from "../components/ChatMessage";
import { Composer } from "../components/Composer";
import { Sidebar } from "../components/Sidebar";
import { clearChat, decide, isServerUp, OFFLINE_MESSAGE, sendMessage } from "../lib/api";
import { Item } from "../types";

const SUGGESTIONS = [
  "Show my most recent repos",
  "Do I have any unread email?",
  "What's on my calendar this week?",
];

const newId = () => crypto.randomUUID();

export default function Home() {
  const [items, setItems] = useState<Item[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const [sessionTokens, setSessionTokens] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    isServerUp().then(setOnline);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [items, busy]);

  const add = (item: Item) => setItems((prev) => [...prev, item]);

  const update = (id: string, patch: Partial<Extract<Item, { kind: "approval" }>>) =>
    setItems((prev) =>
      prev.map((it) => (it.id === id && it.kind === "approval" ? { ...it, ...patch } : it)),
    );

  const showError = (err: unknown) => {
    const text = err instanceof Error ? err.message : String(err);
    if (text === OFFLINE_MESSAGE) setOnline(false);
    add({ kind: "error", id: newId(), text });
  };

  async function send(text: string) {
    add({ kind: "user", id: newId(), text });
    setInput("");
    setBusy(true);
    try {
      const data = await sendMessage(text);
      setOnline(true);
      if (data.error) throw new Error(data.error);

      // Tool names the agent called this turn, without repeats.
      const tools = [...new Set((data.steps ?? []).filter((s) => s.type === "tool_call").map((s) => s.name))];
      if (data.answer) {
        add({ kind: "reply", id: newId(), text: data.answer, tools, tokens: data.tokens?.turn });
      }
      if (data.pending) {
        add({ kind: "approval", id: newId(), pending: data.pending, status: "waiting" });
      }
      if (data.tokens) setSessionTokens(data.tokens.session);
    } catch (err) {
      showError(err);
    } finally {
      setBusy(false);
    }
  }

  async function onDecide(item: Extract<Item, { kind: "approval" }>, approved: boolean) {
    update(item.id, { status: "working" });
    try {
      const res = await decide(item.pending.id, approved);
      if (res.error) update(item.id, { status: "failed", result: res.error });
      else update(item.id, { status: approved ? "approved" : "declined", result: res.result });
    } catch (err) {
      update(item.id, { status: "waiting" }); // let them try again
      showError(err);
    }
  }

  async function newChat() {
    if (items.length === 0) return;
    if (!confirm("Start a new chat? one_place will forget this conversation.")) return;
    try {
      await clearChat();
      setItems([]);
      setSessionTokens(0);
    } catch (err) {
      showError(err);
    }
  }

  const composer = (
    <Composer value={input} onChange={setInput} onSend={() => send(input.trim())} disabled={busy} />
  );

  return (
    <div className="flex h-dvh">
      <Sidebar online={online} sessionTokens={sessionTokens} onNewChat={newChat} disabled={busy} />

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Small-screen top bar (the sidebar is hidden there) */}
        <header className="flex items-center justify-between px-4 py-3 md:hidden">
          <span className="font-semibold">one_place</span>
          <button onClick={newChat} disabled={busy} aria-label="New chat" className="rounded-lg p-2 hover:bg-hover">
            <SquarePen size={18} />
          </button>
        </header>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 pb-24">
            <h1 className="mb-8 text-center text-3xl font-semibold">What can I help with?</h1>
            <div className="w-full max-w-3xl">{composer}</div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  disabled={busy}
                  className="rounded-full border border-line px-4 py-2 text-sm text-muted hover:bg-hover hover:text-ink"
                >
                  {s}
                </button>
              ))}
            </div>
            {online === false && (
              <p className="mt-6 max-w-md text-center text-sm text-danger">
                Can&apos;t reach the server. Start the backend, then reload this page.
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
              <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
                {items.map((item) =>
                  item.kind === "approval" ? (
                    <ApprovalCard key={item.id} item={item} onDecide={(ok) => onDecide(item, ok)} />
                  ) : (
                    <ChatMessage key={item.id} item={item} />
                  ),
                )}
                {busy && (
                  <div aria-label="one_place is thinking" className="thinking h-3 w-3 rounded-full bg-ink" />
                )}
                <div ref={bottomRef} />
              </div>
            </div>

            <div className="mx-auto w-full max-w-3xl px-4 pb-3">
              {composer}
              <p className="mt-2 text-center text-xs text-muted">
                Enter to send, Shift+Enter for a new line. Nothing is sent or booked until you approve it.
              </p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
