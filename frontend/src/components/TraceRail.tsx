import React from "react";
import { motion } from "framer-motion";
import { Cpu, CornerDownRight } from "lucide-react";
import { Step } from "../types";

interface TraceRailProps {
  currentSteps: Step[];
  activeStepIndex: number;
  previousSteps: Step[];
}

export const TraceRail: React.FC<TraceRailProps> = ({
  currentSteps,
  activeStepIndex,
  previousSteps,
}) => {
  return (
    <div className="flex-1 rounded-2xl bg-tide/40 border border-tide-hi/40 p-4 shadow-lg backdrop-blur-sm flex flex-col overflow-hidden relative">
      <div className="flex items-center justify-between mb-3 border-b border-tide-hi/20 pb-2 select-none">
        <h2 className="font-fraunces text-md font-bold text-moonlight flex items-center gap-2 tracking-wide">
          Trace Rail
        </h2>
        <span className="text-[10px] font-mono text-haze uppercase tracking-widest">Observatory view</span>
      </div>

      <div className="flex-1 overflow-y-auto font-mono text-xs pr-1 relative flex flex-col justify-start min-h-[160px]">
        {currentSteps.length === 0 ? (
          previousSteps.length > 0 ? (
            <div className="opacity-40 flex flex-col gap-2.5">
              <div className="text-[10px] text-haze/80 uppercase tracking-widest font-sans mb-1 select-none">
                Previous Request Trace:
              </div>
              {previousSteps.map((step, idx) => (
                <div key={idx} className="flex flex-col relative pl-4 border-l border-tide-hi/50 pb-2 last:pb-0">
                  {renderTraceStep(step, true)}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 text-center py-6 text-haze/60 select-none">
              <Cpu size={24} className="mb-2 opacity-40 animate-pulse text-aurora" />
              <p className="font-sans text-[11px]">System ready. Send a request to see the agent operations trace rail.</p>
            </div>
          )
        ) : (
          <div className="flex flex-col gap-2.5">
            {currentSteps.map((step, idx) => {
              const isPassed = idx <= activeStepIndex;
              const isCurrent = idx === activeStepIndex;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: isCurrent ? 1 : isPassed ? 0.95 : 0.25, x: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`flex flex-col relative pl-5 border-l ${
                    isPassed ? "border-aurora" : "border-tide-hi/30"
                  } pb-2.5 last:pb-0`}
                >
                  {/* Connecting point node */}
                  <div
                    className={`absolute -left-[5px] top-[6px] w-2.5 h-2.5 rounded-full border transition-all duration-300 ${
                      isCurrent
                        ? "bg-brass border-brass shadow-[0_0_8px_rgba(200,135,63,0.8)] scale-125"
                        : isPassed
                        ? "bg-aurora border-aurora"
                        : "bg-tide-hi border-tide-hi"
                    }`}
                  />
                  {renderTraceStep(step, isCurrent)}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

function renderTraceStep(step: Step, isHighlight: boolean) {
  switch (step.type) {
    case "routing":
      return (
        <div className="font-mono leading-relaxed">
          <span className="text-haze">orchestrator hears you</span>
          <div className="flex items-center gap-1 mt-1 text-brass font-bold">
            <CornerDownRight size={10} className="ml-1" />
            <span>routes → {step.to?.replace("_specialist", "")} specialist</span>
          </div>
        </div>
      );
    case "tool_call":
      return (
        <div className="flex justify-between w-full font-mono leading-relaxed">
          <span className="text-moonlight/80 ml-3">└─ tool: {step.name}</span>
          {step.tokens && (
            <span className="text-aurora/85 tabular-nums">+{step.tokens} tok</span>
          )}
        </div>
      );
    case "tool_result":
      return (
        <div className="flex justify-between w-full font-mono leading-relaxed">
          <span className="text-haze/80 ml-3">└─ tool result ready</span>
          {step.tokens && (
            <span className="text-aurora/70 tabular-nums">+{step.tokens} tok</span>
          )}
        </div>
      );
    case "answer":
      return (
        <div className="flex justify-between w-full border-t border-tide-hi/25 pt-1.5 mt-1 font-mono leading-relaxed select-none">
          <span className="text-aurora font-semibold">└─ answer ready</span>
          {step.tokens && (
            <span className="text-aurora font-bold tabular-nums">
              {step.tokens.toLocaleString()} tok total
            </span>
          )}
        </div>
      );
    default:
      return null;
  }
}
