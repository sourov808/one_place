import React from "react";
import { Wifi, WifiOff, RefreshCw } from "lucide-react";

interface HeaderProps {
  isDemoMode: boolean;
  onToggleDemoMode: () => void;
  apiBase: string;
  onApiBaseChange: (url: string) => void;
  isWaitingResponse: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  isDemoMode,
  onToggleDemoMode,
  apiBase,
  onApiBaseChange,
  isWaitingResponse,
}) => {
  return (
    <header className="relative z-10 mb-6 flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-tide/60 border border-tide-hi/80 backdrop-blur-md shadow-lg shadow-black/10">
      <div className="flex items-center gap-3">
        <span className="text-brass text-lg font-bold">✦</span>
        <h1 className="font-fraunces text-2xl font-bold tracking-tight text-moonlight hover:text-brass transition-colors cursor-default">
          one_hub
        </h1>
        <span className="text-[10px] uppercase tracking-widest text-haze bg-tide-hi/60 px-2 py-0.5 rounded border border-tide-hi">
          desk v1.0
        </span>
      </div>

      <div className="flex items-center gap-3 text-sm">
        {/* Connection status */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono border ${
            isDemoMode
              ? "bg-brass/10 text-brass border-brass/20"
              : "bg-aurora/10 text-aurora border-aurora/20"
          }`}
        >
          {isDemoMode ? <WifiOff size={12} /> : <Wifi size={12} />}
          <span>{isDemoMode ? "Demo Mode" : "Live API"}</span>
        </div>

        {/* Mode Switcher */}
        <button
          onClick={onToggleDemoMode}
          className="px-3 py-1 bg-tide-hi text-moonlight rounded-lg border border-tide-hi hover:border-brass/50 transition-all font-sans text-xs flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw size={12} className={isWaitingResponse ? "animate-spin" : ""} />
          Toggle {isDemoMode ? "Live API" : "Demo Mode"}
        </button>

        {/* Backend URL Input */}
        <div className="hidden sm:flex items-center bg-tide-hi/50 border border-tide-hi rounded-lg px-2 text-xs font-mono focus-within:border-brass/50">
          <span className="text-haze pr-1">url:</span>
          <input
            type="text"
            value={apiBase}
            onChange={(e) => onApiBaseChange(e.target.value)}
            className="bg-transparent border-none text-aurora outline-none py-1 w-[140px]"
            title="FastAPI server URL"
          />
        </div>
      </div>
    </header>
  );
};
