"use client";

import { useMemo, useRef, useState } from "react";
import {
  Camera,
  ChevronDown,
  Loader2,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  X,
} from "lucide-react";
import {
  EXPENSE_CATEGORIES,
  useExpensesStore,
  type Expense,
  type ExpenseCategory,
} from "@/store/useExpensesStore";
import { scanReceipt } from "@/lib/receipts/scan";
import { fromISODate, MONTH_NAMES } from "@/lib/date";

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function monthKey(iso: string) {
  return iso.slice(0, 7); // YYYY-MM
}

function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function Expenses() {
  const expenses = useExpensesStore((s) => s.expenses);
  const addExpense = useExpensesStore((s) => s.addExpense);
  const deleteExpense = useExpensesStore((s) => s.deleteExpense);

  const fileRef = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ExpenseCategory | "All">("All");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editing, setEditing] = useState<Expense | null>(null);

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-picking the same file
    if (!file) return;
    setError(null);
    setScanning(true);
    try {
      const draft = await scanReceipt(file);
      const id = addExpense(draft);
      setExpanded(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed.");
    } finally {
      setScanning(false);
    }
  };

  const filtered = useMemo(
    () => (filter === "All" ? expenses : expenses.filter((e) => e.category === filter)),
    [expenses, filter],
  );

  // Group by month (newest first), each group sorted by date desc.
  const groups = useMemo(() => {
    const map = new Map<string, Expense[]>();
    for (const e of filtered) {
      const k = monthKey(e.date);
      const arr = map.get(k);
      if (arr) arr.push(e);
      else map.set(k, [e]);
    }
    return Array.from(map.entries())
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map(([key, items]) => ({
        key,
        items: [...items].sort((a, b) => (a.date < b.date ? 1 : -1)),
        total: items.reduce((sum: number, e: Expense) => sum + e.total, 0),
        currency: items[0]?.currency ?? "USD",
      }));
  }, [filtered]);

  const thisMonth = monthKey(new Date().toISOString());
  const monthTotal = useMemo(
    () => expenses.filter((e) => monthKey(e.date) === thisMonth).reduce((s, e) => s + e.total, 0),
    [expenses, thisMonth],
  );
  const primaryCurrency = expenses[0]?.currency ?? "USD";

  return (
    <div className="mx-auto flex h-full max-w-5xl flex-col px-4 py-6 md:px-12 md:py-10">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onPick}
      />

      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-text-parchment md:text-4xl">
            Expenses
          </h1>
          <p className="mt-1 text-text-bone">Snap a receipt — it lands in the table.</p>
        </div>
        <button
          onClick={() => fileRef.current?.click()}
          disabled={scanning}
          className="flex items-center gap-2 rounded-DEFAULT bg-accent-primary px-4 py-2.5 text-sm font-medium text-text-parchment transition-colors hover:bg-accent-hover active:scale-[0.97] disabled:opacity-60"
        >
          {scanning ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
          {scanning ? "Reading receipt…" : "Scan receipt"}
        </button>
      </div>

      {error && (
        <div className="mb-4 flex items-center justify-between rounded-DEFAULT border border-accent-terracotta/40 bg-accent-terracotta/10 px-4 py-2.5 text-sm text-text-parchment">
          <span>{error}</span>
          <button onClick={() => setError(null)} className="text-text-bone hover:text-text-parchment">
            <X size={15} />
          </button>
        </div>
      )}

      {/* Stat cards */}
      <div className="mb-6 grid grid-cols-3 gap-4">
        <Stat label="This month" value={money(monthTotal, primaryCurrency)} />
        <Stat label="Receipts" value={String(expenses.length)} />
        <Stat
          label="All-time"
          value={money(
            expenses.reduce((s, e) => s + e.total, 0),
            primaryCurrency,
          )}
        />
      </div>

      {/* Category filter */}
      <div className="custom-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1">
        {(["All", ...EXPENSE_CATEGORIES] as const).map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filter === c
                ? "bg-accent-primary text-text-parchment"
                : "bg-background-secondary text-text-bone hover:text-text-parchment"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="custom-scrollbar flex-1 space-y-6 overflow-y-auto">
        {groups.length === 0 && (
          <button
            onClick={() => fileRef.current?.click()}
            className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-border-ash py-14 text-text-stone transition-colors hover:border-accent-primary hover:text-accent-primary"
          >
            <Receipt size={28} strokeWidth={1.5} />
            <span className="font-mono text-xs">No expenses yet — scan your first receipt</span>
          </button>
        )}

        {groups.map((g) => (
          <div key={g.key}>
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="font-display text-lg font-semibold text-text-parchment">
                {monthLabel(g.key)}
              </h2>
              <span className="font-mono text-sm text-accent-primary">
                {money(g.total, g.currency)}
              </span>
            </div>
            <div className="space-y-2">
              {g.items.map((e) => (
                <ExpenseRow
                  key={e.id}
                  expense={e}
                  open={expanded === e.id}
                  onToggle={() => setExpanded(expanded === e.id ? null : e.id)}
                  onEdit={() => setEditing(e)}
                  onDelete={() => deleteExpense(e.id)}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {editing && <EditModal expense={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border-ash bg-background-secondary p-4">
      <p className="font-mono text-[11px] uppercase tracking-wide text-text-stone">{label}</p>
      <p className="mt-1 font-display text-xl font-semibold text-text-parchment">{value}</p>
    </div>
  );
}

function ExpenseRow({
  expense: e,
  open,
  onToggle,
  onEdit,
  onDelete,
}: {
  expense: Expense;
  open: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const hasItems = e.lineItems.length > 0;
  return (
    <div className="group rounded-xl border border-border-ash bg-background-secondary">
      <div className="flex items-center gap-3 p-4">
        <button
          onClick={onToggle}
          disabled={!hasItems}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-DEFAULT bg-background-tertiary text-accent-primary disabled:opacity-50"
        >
          {hasItems ? (
            <ChevronDown size={18} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          ) : (
            <Receipt size={16} />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-text-parchment">{e.merchant}</p>
          <p className="font-mono text-[11px] text-text-stone">
            {fromISODate(e.date).toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
            {"  ·  "}
            <span className="text-accent-sage">{e.category}</span>
          </p>
        </div>
        <span className="font-mono text-sm text-text-parchment">{money(e.total, e.currency)}</span>
        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <button onClick={onEdit} className="p-1 text-text-stone hover:text-accent-primary">
            <Pencil size={15} />
          </button>
          <button onClick={onDelete} className="p-1 text-text-stone hover:text-accent-terracotta">
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {open && hasItems && (
        <div className="border-t border-border-ash px-4 py-3">
          <table className="w-full text-sm">
            <tbody>
              {e.lineItems.map((li, i) => (
                <tr key={i} className="text-text-bone">
                  <td className="py-1 pr-2">
                    {li.name}
                    {li.quantity && li.quantity !== 1 ? (
                      <span className="text-text-stone"> ×{li.quantity}</span>
                    ) : null}
                  </td>
                  <td className="py-1 text-right font-mono text-text-parchment">
                    {li.price != null ? money(li.price, e.currency) : "—"}
                  </td>
                </tr>
              ))}
              {e.tax != null && (
                <tr className="text-text-stone">
                  <td className="py-1 pr-2">Tax</td>
                  <td className="py-1 text-right font-mono">{money(e.tax, e.currency)}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function EditModal({ expense, onClose }: { expense: Expense; onClose: () => void }) {
  const updateExpense = useExpensesStore((s) => s.updateExpense);
  const [merchant, setMerchant] = useState(expense.merchant);
  const [date, setDate] = useState(expense.date);
  const [total, setTotal] = useState(String(expense.total));
  const [category, setCategory] = useState<ExpenseCategory>(expense.category);
  const [note, setNote] = useState(expense.note ?? "");

  const save = () => {
    updateExpense(expense.id, {
      merchant: merchant.trim() || "Unknown merchant",
      date,
      total: parseFloat(total) || 0,
      category,
      note: note.trim() || undefined,
    });
    onClose();
  };

  const inputCls =
    "w-full rounded-DEFAULT border border-border-ash bg-background-tertiary px-3 py-2 text-sm text-text-parchment placeholder:text-text-stone outline-none focus:border-accent-primary";

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(ev) => ev.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-border-ash bg-background-secondary p-6"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-text-parchment">Edit expense</h2>
          <button onClick={onClose} className="text-text-bone hover:text-text-parchment">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3">
          <input className={inputCls} value={merchant} onChange={(e) => setMerchant(e.target.value)} placeholder="Merchant" />
          <div className="flex gap-3">
            <input className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <input
              className={inputCls}
              type="number"
              step="0.01"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
              placeholder="Total"
            />
          </div>
          <select
            className={inputCls}
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" />
        </div>
        <div className="mt-5 flex gap-2">
          <button
            onClick={save}
            className="flex flex-1 items-center justify-center gap-2 rounded-DEFAULT bg-accent-primary py-2.5 text-sm font-medium text-text-parchment transition-colors hover:bg-accent-hover"
          >
            <Plus size={15} /> Save
          </button>
          <button
            onClick={onClose}
            className="rounded-DEFAULT border border-border-ash px-4 py-2.5 text-sm text-text-bone hover:text-text-parchment"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
