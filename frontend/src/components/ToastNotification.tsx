import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, AlertCircle, Sparkles } from "lucide-react";
import { ToastState } from "../types";

interface ToastNotificationProps {
  toast: ToastState | null;
}

export const ToastNotification: React.FC<ToastNotificationProps> = ({ toast }) => {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 border backdrop-blur-lg ${
            toast.type === "success"
              ? "bg-aurora/15 border-aurora/35 text-aurora"
              : toast.type === "error"
              ? "bg-coral/15 border-coral/35 text-coral"
              : "bg-brass/15 border-brass/35 text-brass"
          }`}
        >
          {toast.type === "success" ? (
            <Check size={16} />
          ) : toast.type === "error" ? (
            <AlertCircle size={16} />
          ) : (
            <Sparkles size={16} />
          )}
          <span className="font-sans text-xs font-medium">{toast.message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
