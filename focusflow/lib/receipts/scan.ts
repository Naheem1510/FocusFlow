/**
 * receipts/scan.ts — Client helper for the receipt scanner. Downscales the
 * chosen image (keeps the request small + under Anthropic's per-image limit),
 * posts it to the Worker's /api/receipts/scan endpoint, and normalises the
 * result into an ExpenseDraft ready for the store.
 */

import { getWorkerHttpUrl } from "@/lib/vault/config";
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type ExpenseDraft,
  type LineItem,
} from "@/store/useExpensesStore";
import { todayISO } from "@/lib/date";

const MAX_EDGE = 1600; // px — plenty for receipt OCR, keeps upload light
const JPEG_QUALITY = 0.82;

/** Downscale a File to a base64 JPEG (no data: prefix), longest edge ≤ MAX_EDGE. */
export async function fileToScaledBase64(
  file: File,
): Promise<{ base64: string; mediaType: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Could not decode the image."));
    el.src = dataUrl;
  });

  const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image processing is not supported here.");
  ctx.drawImage(img, 0, 0, w, h);

  const out = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  return { base64: out.split(",")[1], mediaType: "image/jpeg" };
}

function coerceNumber(v: unknown): number | null {
  const n = typeof v === "string" ? parseFloat(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
}

function normalise(raw: Record<string, unknown>): ExpenseDraft {
  const category = EXPENSE_CATEGORIES.includes(raw.category as ExpenseCategory)
    ? (raw.category as ExpenseCategory)
    : "Other";

  const lineItems: LineItem[] = Array.isArray(raw.lineItems)
    ? raw.lineItems.map((li) => {
        const item = (li ?? {}) as Record<string, unknown>;
        return {
          name: String(item.name ?? "").trim() || "Item",
          quantity: coerceNumber(item.quantity),
          price: coerceNumber(item.price),
        };
      })
    : [];

  const dateStr = typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date)
    ? raw.date
    : todayISO();

  return {
    merchant: String(raw.merchant ?? "").trim() || "Unknown merchant",
    date: dateStr,
    currency: (String(raw.currency ?? "").trim().toUpperCase() || "USD").slice(0, 3),
    subtotal: coerceNumber(raw.subtotal),
    tax: coerceNumber(raw.tax),
    total: coerceNumber(raw.total) ?? 0,
    category,
    lineItems,
  };
}

/** Scan a receipt image and return a draft expense. Throws on failure. */
export async function scanReceipt(file: File): Promise<ExpenseDraft> {
  const { base64, mediaType } = await fileToScaledBase64(file);

  const res = await fetch(`${getWorkerHttpUrl()}/api/receipts/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image: base64, mediaType }),
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error || "Scan failed. Please try again.");
  }

  const data = (await res.json()) as { receipt?: Record<string, unknown> };
  if (!data.receipt) throw new Error("Scan returned no data.");
  return normalise(data.receipt);
}
