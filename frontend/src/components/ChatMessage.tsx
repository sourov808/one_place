"use client";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { Item } from "../types";

type TextItem = Exclude<Item, { kind: "approval" }>;

function Markdown({ text }: { text: string }) {
  return (
    <div className="reply">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      onClick={copy}
      aria-label={copied ? "Copied" : "Copy reply"}
      title={copied ? "Copied" : "Copy"}
      className="rounded-lg p-1.5 text-muted hover:bg-hover hover:text-ink"
    >
      {copied ? <Check size={16} /> : <Copy size={16} />}
    </button>
  );
}

// "Used list_repos and read_file. 412 tokens."
function UsageLine({ tools, tokens }: { tools: string[]; tokens?: number }) {
  if (tools.length === 0 && !tokens) return null;
  return (
    <span className="text-xs text-muted">
      {tools.length > 0 && (
        <>
          Used{" "}
          {tools.map((name, i) => (
            <span key={name}>
              <code className="font-mono">{name}</code>
              {i < tools.length - 2 ? ", " : i === tools.length - 2 ? " and " : ""}
            </span>
          ))}
          .{" "}
        </>
      )}
      {tokens ? `${tokens.toLocaleString()} tokens.` : ""}
    </span>
  );
}

export function ChatMessage({ item }: { item: TextItem }) {
  if (item.kind === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[80%] whitespace-pre-wrap rounded-3xl bg-bubble px-5 py-2.5 leading-relaxed">
          {item.text}
        </p>
      </div>
    );
  }

  if (item.kind === "error") {
    return (
      <div className="rounded-2xl border border-danger/40 px-4 py-3 text-danger">
        <Markdown text={item.text} />
      </div>
    );
  }

  return (
    <div className="group">
      <Markdown text={item.text} />
      <div className="mt-1 flex items-center gap-2">
        <CopyButton text={item.text} />
        <UsageLine tools={item.tools} tokens={item.tokens} />
      </div>
    </div>
  );
}
