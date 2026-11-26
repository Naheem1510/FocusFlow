import { create } from "zustand";
import { persist } from "zustand/middleware";
import { uid } from "@/lib/id";

/** Spending categories — kept in sync with the worker's RECEIPT_SCHEMA enum. */
export const EXPENSE_CATEGORIES = [
  "Groceries",
  "Dining",
  "Transport",
  "Shopping",
  "Utilities",
  "Health",
  "Entertainment",
  "Travel",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface LineItem {
  name: string;
  quantity: number | null;
  price: number | null;
}

export interface Expense {
  id: string;
  merchant: string;
  date: string; // ISO YYYY-MM-DD (purchase date)
  currency: string; // ISO 4217, e.g. "USD"
  subtotal: number | null;
  tax: number | null;
  total: number;
  category: ExpenseCategory;
  lineItems: LineItem[];
  note?: string;
  createdAt: number;
}

/** The shape returned by the scan endpoint, before we mint an id/createdAt. */
export type ExpenseDraft = Omit<Expense, "id" | "createdAt">;

interface ExpensesState {
  expenses: Expense[];
  addExpense: (draft: ExpenseDraft) => string;
  updateExpense: (id: string, patch: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;
  /** Reinserts a deleted expense — powers the Undo toast. */
  restoreExpense: (expense: Expense) => void;
}

export const useExpensesStore = create<ExpensesState>()(
  persist(
    (set) => ({
      expenses: [],

      addExpense: (draft) => {
        const id = uid("e-");
        const expense: Expense = { ...draft, id, createdAt: Date.now() };
        set((s) => ({ expenses: [expense, ...s.expenses] }));
        return id;
      },

      updateExpense: (id, patch) =>
        set((s) => ({
          expenses: s.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        })),

      deleteExpense: (id) =>
        set((s) => ({ expenses: s.expenses.filter((e) => e.id !== id) })),

      restoreExpense: (expense) =>
        set((s) =>
          s.expenses.some((e) => e.id === expense.id) ? s : { expenses: [expense, ...s.expenses] },
        ),
    }),
    { name: "focusflow-expenses" },
  ),
);
