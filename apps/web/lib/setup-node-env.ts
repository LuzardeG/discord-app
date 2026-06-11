import { AsyncLocalStorage } from "node:async_hooks";
import { config } from "dotenv";
import { resolve } from "node:path";

// Load monorepo root .env (works when cwd is apps/web or repo root)
config({ path: resolve(process.cwd(), ".env"), quiet: true });
config({ path: resolve(process.cwd(), "../../.env"), quiet: true });

// Required for Next.js 15 custom servers (tsx / ESM loaders)
if (typeof (globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage !== "function") {
  (globalThis as { AsyncLocalStorage: typeof AsyncLocalStorage }).AsyncLocalStorage =
    AsyncLocalStorage;
}
