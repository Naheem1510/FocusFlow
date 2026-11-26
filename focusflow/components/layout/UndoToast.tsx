"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Undo2, X } from "lucide-react";
import { useToastStore } from "@/store/useToastStore";

/** Bottom-center "Undo" toast for reversible deletes, shown over Surface or Vault. */
export function UndoToast() {
  const toast = useToastStore((s) => s.toast);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[70] flex justify-center px-4 md:bottom-6">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="pointer-events-auto flex items-center gap-3 glass rounded-full py-2 pl-5 pr-2 text-sm text-text-parchment"
          >
            <span>{toast.message}</span>
            <button
              onClick={() => {
                toast.onUndo();
                dismiss();
              }}
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-accent-primary transition-colors hover:bg-accent-soft"
            >
              <Undo2 size={14} /> Undo
            </button>
            <button
              onClick={dismiss}
              aria-label="Dismiss"
              className="grid h-7 w-7 flex-shrink-0 place-items-center rounded-full text-text-stone transition-colors hover:bg-background-tertiary hover:text-text-parchment"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
