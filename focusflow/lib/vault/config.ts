/**
 * config.ts — Resolves the Cloudflare Worker base URL for the Vault relay and
 * account sync (the secure-workspace project). Every build talks to the deployed
 * worker by default so accounts work the same on every device. To develop
 * against a local `wrangler dev` worker (which has its own, empty account
 * store), set NEXT_PUBLIC_WORKER_URL=http://localhost:8787 in .env.local.
 */

const DEPLOYED_WORKER = "https://focusflow.naheemtanny69.workers.dev";

export function getWorkerHttpUrl(): string {
  return (process.env.NEXT_PUBLIC_WORKER_URL || DEPLOYED_WORKER).replace(/\/$/, "");
}

export function getWorkerWsUrl(): string {
  return getWorkerHttpUrl()
    .replace(/^https:/, "wss:")
    .replace(/^http:/, "ws:");
}
