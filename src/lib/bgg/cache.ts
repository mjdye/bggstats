import { createHash } from "crypto";
import { promises as fs } from "fs";
import path from "path";

/**
 * Two-layer cache: in-process memory map plus a JSON file cache under
 * .cache/bgg so dev-server restarts don't re-hit BGG's rate limits.
 * Expired entries are kept around so callers can serve stale data when
 * BGG errors out or throttles us.
 */

interface CacheEntry {
  value: unknown;
  expires: number;
}

const memory = new Map<string, CacheEntry>();
// Honor BGG_CACHE_DIR so a hosting platform can point the disk cache at a
// mounted persistent volume (e.g. Railway volume at /data) instead of the
// ephemeral working directory. Falls back to .cache/bgg locally.
const CACHE_DIR =
  process.env.BGG_CACHE_DIR ?? path.join(process.cwd(), ".cache", "bgg");

function fileFor(key: string): string {
  const hash = createHash("sha1").update(key).digest("hex");
  return path.join(CACHE_DIR, `${hash}.json`);
}

export interface CacheHit {
  value: unknown;
  fresh: boolean;
}

export async function cacheGet(key: string): Promise<CacheHit | null> {
  const hit = memory.get(key);
  if (hit) return { value: hit.value, fresh: hit.expires > Date.now() };

  try {
    const raw = await fs.readFile(fileFor(key), "utf8");
    const entry = JSON.parse(raw) as CacheEntry;
    memory.set(key, entry);
    return { value: entry.value, fresh: entry.expires > Date.now() };
  } catch {
    return null; // missing or unreadable file — treat as a miss
  }
}

export async function cacheSet(
  key: string,
  value: unknown,
  ttlMs: number
): Promise<void> {
  const entry: CacheEntry = { value, expires: Date.now() + ttlMs };
  memory.set(key, entry);
  try {
    await fs.mkdir(CACHE_DIR, { recursive: true });
    await fs.writeFile(fileFor(key), JSON.stringify(entry));
  } catch {
    // Read-only filesystem (e.g. serverless) — memory layer still works.
  }
}
