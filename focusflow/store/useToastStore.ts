import { create } from "zustand";

interface UndoToast {
  id: number;
  message: string;
  onUndo: () => void;
}

interface ToastState {
  toast: UndoToast | null;
  /** Shows an "Undo" toast for a few seconds, replacing any toast already showing. */
  showUndo: (message: string, onUndo: () => void) => void;
  dismiss: () => void;
}

const DURATION_MS = 5000;
let timer: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  toast: null,

  showUndo: (message, onUndo) => {
    if (timer) clearTimeout(timer);
    const id = Date.now();
    set({ toast: { id, message, onUndo } });
    timer = setTimeout(() => {
      set((s) => (s.toast?.id === id ? { toast: null } : s));
    }, DURATION_MS);
  },

  dismiss: () => {
    if (timer) clearTimeout(timer);
    set({ toast: null });
  },
}));
