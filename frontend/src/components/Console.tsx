import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Terminal, RefreshCw, ArrowRight, Lock } from "lucide-react";
import { Message, Step, PendingApproval } from "../types";

interface ConsoleProps {
  messages: Message[];
  inputValue: string;
  onInputChange: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onResetMemory: () => void;
  isWaitingResponse: boolean;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  pendingApproval: PendingApproval | null;
  currentSteps: Step[];
}

// Custom simple markdown and table parser
const renderMarkdown = (text: string) => {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  let inTable = false;
  let tableHeaders: string[] = [];
  let tableRows: string[][] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Table parsing
    if (line.startsWith("|") && line.endsWith("|")) {
      if (!inTable) {
        inTable = true;
        tableHeaders = line
          .split("|")
          .map((c) => c.trim())
          .filter((c) => c !== "");
        // Skip separator line if next
        if (i + 1 < lines.length && lines[i + 1].includes("---|")) {
          i++;
        }
      } else {
        const row = line
          .split("|")
          .map((c) => c.trim())
          .filter((c, idx, arr) => idx > 0 && idx < arr.length - 1);
        if (row.length > 0) {
          tableRows.push(row);
        }
      }
      continue;
    } else if (inTable) {
      // Table ended, render it
      elements.push(
        <div key={`table-${i}`} className="overflow-x-auto my-4 rounded-lg border border-tide-hi bg-tide/50">
          <table className="min-w-full divide-y divide-tide-hi font-sans">
            <thead>
              <tr className="bg-tide-hi/30 text-left text-xs font-semibold text-haze">
                {tableHeaders.map((h, idx) => (
                  <th key={idx} className="px-4 py-2 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-tide-hi/30 text-sm text-moonlight">
              {tableRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-tide-hi/25 transition-colors">
                  {row.map((cell, cIdx) => {
                    // Check if cell is wrapped in backticks
                    const isCode = cell.startsWith("`") && cell.endsWith("`");
                    const cellContent = isCode ? cell.slice(1, -1) : cell;
                    return (
                      <td key={cIdx} className={`px-4 py-2 ${isCode ? "font-mono text-aurora text-xs" : ""}`}>
                        {cellContent}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      inTable = false;
      tableHeaders = [];
      tableRows = [];
    }

    if (line === "") {
      elements.push(<div key={`space-${i}`} className="h-2" />);
      continue;
    }

    // Code block parsing (simplistic)
    if (line.startsWith("```")) {
      const lang = line.slice(3).trim();
      let codeContent = "";
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeContent += lines[i] + "\n";
        i++;
      }
      elements.push(
        <pre
          key={`code-${i}`}
          className="my-3 p-4 bg-tide-hi/40 border border-tide-hi rounded-lg font-mono text-xs text-aurora/90 overflow-x-auto"
        >
          {lang && <div className="text-[10px] text-haze uppercase tracking-widest mb-2 font-sans">{lang}</div>}
          <code>{codeContent.trim()}</code>
        </pre>
      );
      continue;
    }

    // Bullet point parsing
    if (line.startsWith("- ") || line.startsWith("* ")) {
      elements.push(
        <ul key={`ul-${i}`} className="list-disc list-inside ml-4 text-moonlight/90 space-y-1 font-sans">
          <li className="leading-relaxed">
            {parseInlineMarkdown(line.slice(2))}
          </li>
        </ul>
      );
      continue;
    }

    // Headers parsing
    if (line.startsWith("### ")) {
      elements.push(
        <h3 key={`h3-${i}`} className="text-md font-bold font-fraunces text-brass mt-4 mb-2 tracking-wide">
          {line.slice(4)}
        </h3>
      );
      continue;
    }
    if (line.startsWith("## ")) {
      elements.push(
        <h2 key={`h2-${i}`} className="text-lg font-bold font-fraunces text-brass mt-5 mb-2 tracking-wide border-b border-tide-hi pb-1">
          {line.slice(3)}
        </h2>
      );
      continue;
    }
    if (line.startsWith("# ")) {
      elements.push(
        <h1 key={`h1-${i}`} className="text-xl font-bold font-fraunces text-moonlight mt-6 mb-3 tracking-wide">
          {line.slice(2)}
        </h1>
      );
      continue;
    }

    // Plain lines
    elements.push(
      <p key={`p-${i}`} className="leading-relaxed font-sans text-moonlight/95 my-1">
        {parseInlineMarkdown(line)}
      </p>
    );
  }

  // Handle remaining table if file ends
  if (inTable && tableHeaders.length > 0) {
    elements.push(
      <div key="table-end" className="overflow-x-auto my-4 rounded-lg border border-tide-hi bg-tide/50">
        <table className="min-w-full divide-y divide-tide-hi font-sans">
          <thead>
            <tr className="bg-tide-hi/30 text-left text-xs font-semibold text-haze">
              {tableHeaders.map((h, idx) => (
                <th key={idx} className="px-4 py-2">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-tide-hi/30 text-sm text-moonlight">
            {tableRows.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-tide-hi/25 transition-colors">
                {row.map((cell, cIdx) => {
                  const isCode = cell.startsWith("`") && cell.endsWith("`");
                  const cellContent = isCode ? cell.slice(1, -1) : cell;
                  return (
                    <td key={cIdx} className={`px-4 py-2 ${isCode ? "font-mono text-aurora text-xs" : ""}`}>
                      {cellContent}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return <div className="space-y-1">{elements}</div>;
};

// Helper for inline markdown like **bold** and `code`
const parseInlineMarkdown = (text: string) => {
  const parts: React.ReactNode[] = [];
  let currentText = text;
  let keyIdx = 0;

  while (currentText.length > 0) {
    const boldIdx = currentText.indexOf("**");
    const codeIdx = currentText.indexOf("`");

    // No bold or code found
    if (boldIdx === -1 && codeIdx === -1) {
      parts.push(<span key={keyIdx++}>{currentText}</span>);
      break;
    }

    // Determine which comes first
    let isBoldFirst = false;
    let minIdx = -1;

    if (boldIdx !== -1 && (codeIdx === -1 || boldIdx < codeIdx)) {
      isBoldFirst = true;
      minIdx = boldIdx;
    } else {
      minIdx = codeIdx;
    }

    // Push preceding normal text
    if (minIdx > 0) {
      parts.push(<span key={keyIdx++}>{currentText.slice(0, minIdx)}</span>);
    }

    currentText = currentText.slice(minIdx);

    if (isBoldFirst) {
      const endBold = currentText.slice(2).indexOf("**");
      if (endBold !== -1) {
        const boldText = currentText.slice(2, 2 + endBold);
        parts.push(
          <strong key={keyIdx++} className="font-bold text-brass">
            {boldText}
          </strong>
        );
        currentText = currentText.slice(4 + endBold);
      } else {
        parts.push(<span key={keyIdx++}>**</span>);
        currentText = currentText.slice(2);
      }
    } else {
      const endCode = currentText.slice(1).indexOf("`");
      if (endCode !== -1) {
        const codeText = currentText.slice(1, 1 + endCode);
        parts.push(
          <code key={keyIdx++} className="px-1.5 py-0.5 rounded bg-tide-hi/50 font-mono text-xs text-aurora font-medium">
            {codeText}
          </code>
        );
        currentText = currentText.slice(2 + endCode);
      } else {
        parts.push(<span key={keyIdx++}>`</span>);
        currentText = currentText.slice(1);
      }
    }
  }

  return parts;
};

export const Console: React.FC<ConsoleProps> = ({
  messages,
  inputValue,
  onInputChange,
  onSubmit,
  onResetMemory,
  isWaitingResponse,
  messagesEndRef,
  pendingApproval,
  currentSteps,
}) => {
  return (
    <section className="lg:col-span-7 xl:col-span-8 flex flex-col rounded-2xl bg-tide/30 border border-tide-hi/40 shadow-xl backdrop-blur-sm overflow-hidden h-[calc(100vh-180px)] min-h-[500px]">
      
      {/* Top Chat Action Bar */}
      <div className="px-5 py-3 border-b border-tide-hi/40 flex items-center justify-between bg-tide/50 text-xs select-none">
        <span className="font-mono text-haze tracking-wider flex items-center gap-1.5">
          <Terminal size={12} /> CONSOLE
        </span>
        <button
          onClick={onResetMemory}
          disabled={isWaitingResponse}
          className="text-haze hover:text-coral transition-colors flex items-center gap-1 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw size={10} /> Clear Memory
        </button>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-6 scroll-smooth">
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                {/* Speaker Header */}
                <div className="flex items-center gap-2 mb-1.5 px-1 select-none">
                  <span className={`text-[10px] uppercase tracking-widest font-semibold ${isUser ? "text-brass" : "text-haze"}`}>
                    {isUser ? "You" : "Hub"}
                  </span>
                  {!isUser && msg.meta?.specialist && (
                    <span className="text-[9px] font-mono bg-tide-hi/60 border border-tide-hi px-1.5 py-0.5 rounded text-aurora">
                      {msg.meta.specialist}
                    </span>
                  )}
                </div>

                {/* Message Card */}
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm shadow-md transition-all duration-200 ${
                    isUser
                      ? "bg-brass/10 border border-brass/35 text-moonlight select-none hover:bg-brass/15"
                      : "bg-tide/80 border border-tide-hi text-moonlight/95 hover:border-tide-hi/80"
                  }`}
                >
                  {isUser ? (
                    <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                  ) : (
                    renderMarkdown(msg.text)
                  )}
                </div>

                {/* Message Meta Footer */}
                {!isUser && (msg.meta?.tokens || msg.isStreaming) && (
                  <div className="mt-1 flex items-center gap-2 px-1 text-[10px] font-mono text-haze select-none">
                    {msg.isStreaming ? (
                      <span className="flex items-center gap-1 text-aurora animate-pulse">
                        <span className="w-1.5 h-1.5 rounded-full bg-aurora" /> streaming response…
                      </span>
                    ) : (
                      <>
                        <span>cost: {msg.meta?.tokens?.toLocaleString()} tokens</span>
                        {msg.meta?.duration && <span>· {msg.meta.duration}s</span>}
                      </>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}

          {/* Waiting Indicator */}
          {isWaitingResponse && currentSteps.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-start"
            >
              <div className="flex items-center gap-2 mb-1.5 px-1 select-none">
                <span className="text-[10px] uppercase tracking-widest font-semibold text-haze">Hub</span>
              </div>
              <div className="bg-tide/40 border border-tide-hi rounded-xl px-4 py-3">
                <div className="flex items-center gap-2 text-xs font-mono text-haze">
                  <div className="flex space-x-1">
                    <div className="w-1.5 h-1.5 bg-aurora rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <div className="w-1.5 h-1.5 bg-aurora rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <div className="w-1.5 h-1.5 bg-aurora rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                  <span>orchestrator listening…</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Form Action Area */}
      <div className="p-4 border-t border-tide-hi/40 bg-tide/40">
        <form onSubmit={onSubmit} className="relative flex items-center gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            disabled={isWaitingResponse || !!pendingApproval}
            placeholder={
              pendingApproval
                ? "Pending approval... resolve current action first."
                : "Ask one_hub... (e.g. 'list my repos', 'email sam')"
            }
            className="flex-1 bg-tide-hi/50 border border-tide-hi rounded-xl px-4 py-3.5 text-sm text-moonlight placeholder-haze/60 outline-none focus:border-brass/70 focus:ring-1 focus:ring-brass/30 transition-all font-sans"
          />
          <button
            type="submit"
            disabled={!inputValue.trim() || isWaitingResponse || !!pendingApproval}
            className="bg-brass text-harbor p-3.5 rounded-xl font-semibold hover:bg-brass/90 active:scale-95 disabled:opacity-40 disabled:scale-100 disabled:hover:bg-brass transition-all flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowRight size={18} />
          </button>
        </form>

        <div className="mt-2 text-[10px] text-haze/85 text-center flex justify-between select-none px-1">
          <span>Enter to submit query</span>
          {pendingApproval && (
            <span className="text-coral animate-pulse flex items-center gap-1 font-semibold">
              <Lock size={10} /> Desk Locked. Staged action awaiting decision.
            </span>
          )}
        </div>
      </div>
    </section>
  );
};
