import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, Mail, Calendar, ArrowRight } from "lucide-react";
import { PendingApproval } from "../types";

interface ApprovalDeckProps {
  pendingApproval: PendingApproval | null;
  isModalOpen: boolean;
  onApprove: () => void;
  onReject: () => void;
  modalCloseButtonRef: React.RefObject<HTMLButtonElement | null>;
}

export const ApprovalDeck: React.FC<ApprovalDeckProps> = ({
  pendingApproval,
  isModalOpen,
  onApprove,
  onReject,
  modalCloseButtonRef,
}) => {
  return (
    <AnimatePresence>
      {isModalOpen && pendingApproval && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Glass Overlay backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onReject}
            className="absolute inset-0 bg-harbor/80 backdrop-blur-md"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", damping: 20, stiffness: 260 }}
            className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-tide border border-coral/30 shadow-[0_0_50px_rgba(242,116,94,0.18)] flex flex-col focus-within:border-coral/60 transition-colors"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            {/* Coral accent line at the top */}
            <div className="h-1 bg-coral" />

            <div className="p-6">
              {/* Header */}
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg bg-coral/10 text-coral border border-coral/25 animate-pulse">
                  <Lock size={20} />
                </div>
                <div>
                  <h3 id="modal-title" className="font-fraunces text-lg font-bold text-moonlight tracking-wide">
                    Guarded Action Requested
                  </h3>
                  <p className="text-[11px] font-mono text-haze uppercase tracking-widest mt-0.5">
                    Needs human authentication
                  </p>
                </div>
              </div>

              {/* Action Description */}
              <div className="mb-4 bg-tide-hi/40 rounded-xl p-3 border border-tide-hi/50">
                <span className="text-[10px] font-mono text-haze/80 block uppercase tracking-widest mb-1">
                  Requested Operations:
                </span>
                <span className="text-sm font-sans text-moonlight leading-snug">
                  {pendingApproval.verb}
                </span>
              </div>

              {/* Action Previews */}
              <div className="mb-6">
                <span className="text-[10px] font-mono text-haze/80 block uppercase tracking-widest mb-2">
                  Staged details:
                </span>

                {pendingApproval.action === "gmail_send" && (
                  <div className="rounded-xl border border-tide-hi/80 bg-tide-hi/25 overflow-hidden">
                    <div className="border-b border-tide-hi/60 bg-tide-hi/45 p-3 flex items-center gap-2">
                      <Mail size={14} className="text-haze" />
                      <span className="text-xs font-semibold text-moonlight font-sans truncate">
                        Draft: {pendingApproval.preview.recipient || pendingApproval.preview.to}
                      </span>
                    </div>
                    <div className="p-3.5 space-y-2.5 font-sans text-xs">
                      <div>
                        <span className="text-haze font-mono text-[10px]">Subject:</span>
                        <div className="text-moonlight font-medium mt-0.5">{pendingApproval.preview.subject}</div>
                      </div>
                      <div className="pt-2 border-t border-tide-hi/15">
                        <span className="text-haze font-mono text-[10px]">Body preview:</span>
                        <div className="text-moonlight/90 whitespace-pre-line mt-1 bg-tide-hi/10 p-2.5 rounded border border-tide-hi/20 max-h-[140px] overflow-y-auto leading-relaxed">
                          {pendingApproval.preview.body}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {pendingApproval.action === "calendar_book" && (
                  <div className="rounded-xl border border-tide-hi/80 bg-tide-hi/25 overflow-hidden">
                    <div className="border-b border-tide-hi/60 bg-tide-hi/45 p-3 flex items-center gap-2">
                      <Calendar size={14} className="text-haze" />
                      <span className="text-xs font-semibold text-moonlight font-sans truncate">
                        Calendar Invite Staged
                      </span>
                    </div>
                    <div className="p-3.5 space-y-3 font-sans text-xs">
                      <div>
                        <span className="text-haze font-mono text-[10px]">Event Title:</span>
                        <div className="text-moonlight font-semibold text-sm mt-0.5">{pendingApproval.preview.summary}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-tide-hi/15">
                        <div>
                          <span className="text-haze font-mono text-[10px]">Starts:</span>
                          <div className="text-moonlight font-mono mt-0.5">{pendingApproval.preview.start || pendingApproval.preview.dateTime}</div>
                        </div>
                        <div>
                          <span className="text-haze font-mono text-[10px]">Duration / Ends:</span>
                          <div className="text-moonlight font-mono mt-0.5">{pendingApproval.preview.end || "1 hour"}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  ref={modalCloseButtonRef}
                  onClick={onReject}
                  className="flex-1 px-4 py-2.5 bg-tide-hi hover:bg-tide-hi/80 text-moonlight font-medium rounded-xl border border-tide-hi hover:border-coral/45 transition-all text-xs cursor-pointer select-none"
                >
                  Not Now
                </button>
                <button
                  onClick={onApprove}
                  className="flex-1 px-4 py-2.5 bg-coral hover:bg-coral-hi text-white font-bold rounded-xl shadow-lg shadow-coral/15 hover:shadow-coral/25 transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer select-none"
                >
                  <span>Approve Action</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
