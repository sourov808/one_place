import React from "react";
import { motion } from "framer-motion";

interface TokenMeterProps {
  turnTokens: number;
  sessionTokens: number;
  maxTurnTokens?: number;
}

export const TokenMeter: React.FC<TokenMeterProps> = ({
  turnTokens,
  sessionTokens,
  maxTurnTokens = 2000,
}) => {
  return (
    <div className="rounded-2xl bg-tide/40 border border-tide-hi/40 p-4 shadow-lg backdrop-blur-sm flex flex-col select-none">
      <div className="flex items-center justify-between mb-2">
        <span className="font-sans text-xs font-semibold text-haze">Token Meter</span>
        <span className="text-[9px] font-mono text-haze/80 uppercase bg-tide-hi/50 px-1.5 py-0.5 rounded border border-tide-hi">
          Free Tier
        </span>
      </div>

      <div className="space-y-3 font-mono">
        {/* Turn Tokens */}
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-haze">This Turn:</span>
            <span className="text-aurora font-bold tabular-nums">
              {turnTokens.toLocaleString()} tokens
            </span>
          </div>
          {/* Custom Fill Bar */}
          <div className="w-full h-1.5 bg-tide-hi/70 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-aurora shadow-[0_0_6px_#6FE3D2]"
              initial={{ width: "0%" }}
              animate={{ width: `${Math.min((turnTokens / maxTurnTokens) * 100, 100)}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
          </div>
        </div>

        {/* Session Tokens */}
        <div className="flex justify-between items-center text-xs border-t border-tide-hi/20 pt-2.5">
          <span className="text-haze">Session Total:</span>
          <span className="text-moonlight font-bold tabular-nums">
            {sessionTokens.toLocaleString()}
          </span>
        </div>
      </div>
      <p className="mt-2 text-[9px] text-haze/70 text-right leading-none">
        Resets daily · memory bounded to 8 turns
      </p>
    </div>
  );
};
