import React from "react";
import { motion } from "framer-motion";
import { Specialist } from "../types";

interface SpecialistDockProps {
  specialists: Specialist[];
  prefersReducedMotion: boolean;
}

export const SpecialistDock: React.FC<SpecialistDockProps> = ({
  specialists,
  prefersReducedMotion,
}) => {
  return (
    <div className="rounded-2xl bg-tide/40 border border-tide-hi/40 p-4 shadow-lg backdrop-blur-sm flex flex-col gap-3 relative overflow-hidden group">
      <div className="flex items-center justify-between mb-1">
        <h2 className="font-fraunces text-md font-bold text-moonlight flex items-center gap-2 tracking-wide select-none">
          Specialists
        </h2>
        <span className="text-[10px] font-mono text-haze uppercase tracking-widest">Active Crew</span>
      </div>

      <div className="grid grid-cols-1 gap-2.5">
        {specialists.map((spec) => {
          const IconComponent = spec.icon;
          const isActive = spec.state === "active";
          const needsAuth = spec.state === "needs-auth";
          return (
            <motion.div
              key={spec.id}
              animate={
                !prefersReducedMotion
                  ? {
                      y: [0, -3, 0],
                      transition: {
                        duration: 6 + Math.random() * 4,
                        repeat: Infinity,
                        ease: "easeInOut",
                      },
                    }
                  : {}
              }
              className={`relative rounded-xl p-3 border transition-all duration-300 flex items-center gap-3.5 ${
                isActive
                  ? "border-brass bg-brass/5 shadow-[0_0_12px_rgba(200,135,63,0.15)]"
                  : needsAuth
                  ? "border-coral bg-coral/5 shadow-[0_0_12px_rgba(242,116,94,0.15)] animate-pulse"
                  : "border-tide-hi/70 bg-tide/30 hover:border-tide-hi hover:bg-tide/50"
              }`}
            >
              {/* Icon Container */}
              <div
                className={`p-2.5 rounded-lg border transition-colors ${
                  isActive
                    ? "bg-brass/20 border-brass/50 text-brass"
                    : needsAuth
                    ? "bg-coral/20 border-coral/50 text-coral animate-bounce"
                    : "bg-tide-hi/50 border-tide-hi text-haze"
                }`}
              >
                <IconComponent size={18} />
              </div>

              {/* Specialist Meta */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-sans text-xs font-semibold text-moonlight">{spec.name}</span>
                  {isActive && (
                    <span className="text-[8px] uppercase tracking-widest font-mono text-brass animate-pulse">
                      ACTIVE
                    </span>
                  )}
                  {needsAuth && (
                    <span className="text-[8px] uppercase tracking-widest font-mono text-coral font-bold">
                      Guarded
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-mono text-haze/90 truncate block mt-0.5">
                  {spec.status}
                </span>
              </div>

              {/* Indicator bars */}
              {isActive && (
                <div className="absolute left-0 top-1/4 bottom-1/4 w-1 rounded-r bg-brass" />
              )}
              {needsAuth && (
                <div className="absolute left-0 top-1/4 bottom-1/4 w-1 rounded-r bg-coral" />
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
