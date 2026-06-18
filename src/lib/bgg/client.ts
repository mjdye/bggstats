import { XMLParser } from "fast-xml-parser";
import { cacheGet, cacheSet } from "./cache";

/**
 * Low-level BGG XML API2 client.
 *
 * BGG is aggressive about throttling, so every request goes through a
 * serialized queue with a minimum gap between hits, results are cached
 * (memory + disk) with generous TTLs, in-flight requests are deduped,
 * and stale cache entries are served if BGG errors out.
 *
 * The /collection endpoint returns 202 Accepted while BGG builds the
 * export in the background; we poll with backoff until it's ready.
 */

const BASE_URL = "https://boardgamegeek.com/xmlapi2";
const MIN_REQUEST_GAP_MS = 1100;
// Transient 429/5xx retries are capped by count; the 202 "export queued"
// poll is capped by wall-clock time, since BGG can take minutes to build
// a large collection export and that budget is independent of errors.
const MAX_ERROR_RETRIES = 6;
const EXPORT_POLL_BUDGET_MS = 180_000;

export class BggError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
    this.name = "BggError";
  }
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  textNodeName: "text",
  parseTagValue: false,
  parseAttributeValue: false,
  isArray: (name) =>
    ["item", "link", "play", "rank", "name", "error"].includes(name),
});

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Serialize all BGG traffic from this process and keep a minimum gap
// between requests so concurrent page renders don't trip the rate limit.
let queueTail: Promise<unknown> = Promise.resolve();
let lastRequestAt = 0;

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queueTail.then(async () => {
    const wait = lastRequestAt + MIN_REQUEST_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      return await task();
    } finally {
      lastRequestAt = Date.now();
    }
  });
  queueTail = run.catch(() => {});
  return run;
}

/** One rate-limited HTTP round-trip through the shared queue. */
function rateLimitedFetch(url: string): Promise<Response> {
  // Since late 2025 BGG requires registered applications to send a
  // Bearer token: https://boardgamegeek.com/using_the_xml_api
  const token = process.env.BGG_API_TOKEN;
  const headers: Record<string, string> = {
    "User-Agent": "bggstats/0.1 (personal hobby project)",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return enqueue(() => fetch(url, { cache: "no-store", headers }));
}

/**
 * Fetches and returns XML, polling through BGG's 202 "export queued"
 * responses and retrying transient errors. The waits between attempts
 * happen OUTSIDE the request queue, so a single slow collection export
 * (which BGG can make us poll for over a minute) doesn't block other
 * users' requests — only the actual HTTP calls are serialized.
 */
async function fetchXml(url: string): Promise<string> {
  const hasToken = Boolean(process.env.BGG_API_TOKEN);
  const pollDeadline = Date.now() + EXPORT_POLL_BUDGET_MS;
  let pollCount = 0;
  let errorRetries = 0;

  for (;;) {
    const res = await rateLimitedFetch(url);

    if (res.status === 200) return res.text();

    if (res.status === 401) {
      throw new BggError(
        hasToken
          ? "BGG rejected the API token (401). Check BGG_API_TOKEN in .env.local."
          : "BGG now requires a registered API token (401). Set BGG_API_TOKEN in .env.local — see https://boardgamegeek.com/using_the_xml_api",
        401
      );
    }

    if (res.status === 202) {
      // Collection export queued — poll (on a time budget) until BGG has
      // it ready. These sleeps don't hold the queue slot, so other
      // requests keep flowing while we wait.
      if (Date.now() >= pollDeadline) {
        throw new BggError(
          "BGG is still building this export after 3 minutes — it may be a large collection. Try again in a moment.",
          202
        );
      }
      pollCount++;
      await sleep(Math.min(2000 + 1000 * pollCount, 8000));
      continue;
    }

    if (res.status === 429 || res.status >= 500) {
      if (errorRetries >= MAX_ERROR_RETRIES) {
        throw new BggError(`BGG returned ${res.status}`, res.status);
      }
      await sleep(Math.min(1500 * 2 ** errorRetries, 15000));
      errorRetries++;
      continue;
    }

    throw new BggError(`BGG returned ${res.status}`, res.status);
  }
}

const inFlight = new Map<string, Promise<unknown>>();

export async function bggRequest(
  endpoint: string,
  params: Record<string, string | number | undefined>,
  ttlMs: number
): Promise<unknown> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value));
  }
  const url = `${BASE_URL}/${endpoint}?${search.toString()}`;

  const cached = await cacheGet(url);
  if (cached?.fresh) return cached.value;

  const pending = inFlight.get(url);
  if (pending) return pending;

  const request = (async () => {
    try {
      // fetchXml rate-limits each HTTP call internally; don't re-enqueue
      // the whole poll loop here or it deadlocks against its own fetches.
      const xml = await fetchXml(url);
      const parsed = parser.parse(xml) as Record<string, unknown>;
      if (parsed.errors) {
        const errors = parsed.errors as { error?: { message?: string }[] };
        throw new BggError(
          errors.error?.[0]?.message ?? "BGG reported an error"
        );
      }
      await cacheSet(url, parsed, ttlMs);
      return parsed;
    } catch (err) {
      // Serve stale data rather than failing the page outright,
      // but never mask a "no such user" style error.
      if (cached && !(err instanceof BggError && err.status === undefined)) {
        return cached.value;
      }
      throw err;
    } finally {
      inFlight.delete(url);
    }
  })();

  inFlight.set(url, request);
  return request;
}
