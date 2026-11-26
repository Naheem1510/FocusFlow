import { create } from "zustand";

interface ConfirmRequest {
  message: string;
  confirmLabel: string;
  resolve: (ok: boolean) => void;
}

interface ConfirmState {
  request: ConfirmRequest | null;
}

export const useConfirmStore = create<ConfirmState>(() => ({ request: null }));

/** Awaitable replacement for window.confirm(), styled like the rest of the app. */
export function confirmDialog(message: string, confirmLabel = "Delete"): Promise<boolean> {
  return new Promise((resolve) => {
    useConfirmStore.setState({
      request: {
        message,
        confirmLabel,
        resolve: (ok) => {
          useConfirmStore.setState({ request: null });
          resolve(ok);
        },
      },
    });
  });
}
