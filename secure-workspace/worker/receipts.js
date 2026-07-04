/**
 * receipts.js — Receipt-scanning endpoint, powered by Cloudflare Workers AI
 * (the `AI` binding). Takes a base64 image, runs a vision model on Cloudflare's
 * own infrastructure, and returns a JSON expense record with line items. No API
 * key and no external service — it uses the account's free Workers AI allowance.
 */

import { jsonResponse, errorResponse, parseJSON } from './utils.js';

// Llama 3.2 11B Vision — available on the Workers AI free allowance.
const MODEL = '@cf/meta/llama-3.2-11b-vision-instruct';
const MAX_IMAGE_BYTES = 6 * 1024 * 1024;

export const EXPENSE_CATEGORIES = [
  'Groceries',
  'Dining',
  'Transport',
  'Shopping',
  'Utilities',
  'Health',
  'Entertainment',
  'Travel',
  'Other',
];

const PROMPT = `You are a receipt parser. Read this receipt image and return ONLY a JSON object (no prose, no markdown fences) with exactly these keys:
{
  "merchant": string,        // store/vendor name, "" if unreadable
  "date": string,            // purchase date as YYYY-MM-DD, "" if not found
  "currency": string,        // 3-letter ISO code inferred from the receipt, e.g. USD, GBP, EUR
  "subtotal": number|null,   // pre-tax subtotal, or null
  "tax": number|null,        // total tax, or null
  "total": number,           // grand total actually paid
  "category": string,        // one of: ${EXPENSE_CATEGORIES.join(', ')}
  "lineItems": [ { "name": string, "quantity": number|null, "price": number|null } ]
}
All amounts are plain numbers with no currency symbols. Include every purchased line item. Respond with the JSON object only.`;

/** Pull the first balanced JSON object out of a model response. */
function extractJSON(text) {
  if (!text || typeof text !== 'string') return null;
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
}

/**
 * POST /api/receipts/scan  { image: <base64>, mediaType: "image/jpeg" }
 * Returns the parsed expense record.
 */
export async function handleReceiptScan(request, env, ip) {
  if (!env.AI) {
    return errorResponse('Receipt scanning is not configured on the server.', 501);
  }

  const body = await parseJSON(request);
  if (!body) return errorResponse('Invalid JSON');

  const { image } = body;
  if (!image || typeof image !== 'string') {
    return errorResponse('image (base64) required');
  }

  if (image.length * 0.75 > MAX_IMAGE_BYTES) {
    return errorResponse('Image too large. Try a smaller photo.', 413);
  }

  // Workers AI vision expects the raw image bytes as an array of 0–255 ints.
  let bytes;
  try {
    const bin = atob(image);
    bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  } catch {
    return errorResponse('Could not decode the image.', 400);
  }

  let result;
  try {
    result = await env.AI.run(MODEL, {
      image: [...bytes],
      prompt: PROMPT,
      max_tokens: 2048,
      temperature: 0,
    });
  } catch (err) {
    console.error('Workers AI error:', err);
    return errorResponse('Scanning failed. Please try again.', 502);
  }

  const receipt = extractJSON(result?.response);
  if (!receipt) return errorResponse('Could not read the receipt. Try a clearer photo.', 422);

  return jsonResponse({ receipt });
}
