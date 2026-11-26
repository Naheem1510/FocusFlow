"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useConfirmStore } from "@/store/useConfirmStore";
import { SPRING } from "@/lib/motion";

/** iOS-style alert, used in place of window.confirm() for irreversible actions. */
export function ConfirmDialog() {
  const request = useConfirmStore((s) => s.request);

  return (
    <AnimatePresence>
      {request && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="scrim fixed inset-0 z-[80] grid place-items-center p-6"
          onClick={() => request.resolve(false)}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-label={request.message}
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={SPRING}
            onClick={(e) => e.stopPropagation()}
            className="glass w-full max-w-[290px] overflow-hidden rounded-[22px] text-center"
          >
            <p className="px-5 pb-4 pt-5 text-[15px] font-medium leading-snug text-text-parchment">
              {request.message}
            </p>
            <div className="grid grid-cols-2 border-t border-border-ash">
              <button
                autoFocus
                onClick={() => request.resolve(false)}
                className="border-r border-border-ash py-3 text-[15px] text-accent-primary transition-colors hover:bg-background-tertiary"
              >
                Cancel
              </button>
              <button
                onClick={() => request.resolve(true)}
                className="py-3 text-[15px] font-semibold text-accent-terracotta transition-colors hover:bg-background-tertiary"
              >
                {request.confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
