# BGG Stats

A Next.js app for exploring public BoardGameGeek profiles: browse a user's
collection, get game recommendations based on their favorite and
most-played games, and find shelf warmers they should probably sell.

## Setup

BGG locked down the XML API in late 2025 — every request now needs a
Bearer token from a registered application.

1. Register an application and get a token:
   https://boardgamegeek.com/using_the_xml_api
2. Put the token in `.env.local`:

   ```
   BGG_API_TOKEN=your-token-here
   ```

3. Run it:

   ```
   npm install
   npm run dev
   ```

Then open http://localhost:3000 and enter any BGG username (e.g. `Aldie`).

## Features

- **Overview** — collection stats, highest-rated and most-played games,
  recent logged plays.
- **Collection** — full library with the user's ratings, community
  ratings, BGG ranks, and play counts; sortable and filterable.
- **Recommendations** — the XML API has no "fans also like" endpoint, so
  we build a taste profile from the mechanics, categories, and designers
  of the user's favorite (rated ≥ 7) and most-played games, then score a
  candidate pool (≈100 acclaimed games plus the current BGG hotness list)
  against it. Each pick explains which of their games drove it.
- **Games you should sell** — owned games that were never played, or have
  no logged play in over a year, based on collection play counts plus the
  user's play history.

## Caching

BGG throttles aggressively and its `/collection` endpoint queues exports
(HTTP 202), so the client is built around that:

- All BGG traffic goes through a serialized queue with a ≥1.1 s gap
  between requests, with in-flight request deduplication.
- 202 responses are polled with backoff; 429/5xx are retried.
- Parsed responses are cached in memory **and** on disk (`.cache/bgg/`)
  with per-endpoint TTLs: collections/plays 6 h, user profiles 24 h, game
  details 7 days, hotness 12 h.
- If BGG errors while a cached copy exists, the stale copy is served.

First load for a new user can take up to a minute (BGG building the
collection export); after that everything is fast until the TTL expires.

## Deploying

This app expects a **single long-lived Node process**: the request queue
(which rate-limits the shared BGG token), the in-memory cache, the
in-flight dedup, and the multi-minute cold-export poll all assume one
persistent instance. That rules out per-request-timeout serverless hosts
like Vercel Hobby (60 s cap kills cold collection fetches). A container
host such as Railway fits as-is.

### Railway

`railway.json` is included, so it's push-to-deploy:

1. Create a project from this repo (Railway auto-detects Nixpacks).
2. Add an environment variable **`BGG_API_TOKEN`** = your token.
3. **Keep it to one replica** (`numReplicas` is pinned to 1 in
   `railway.json`). Don't enable horizontal autoscaling — extra instances
   each hit BGG independently with the same token and risk throttling.
4. *(Optional, recommended)* Add a **Volume** so the disk cache survives
   restarts and deploys. Mount it at e.g. `/data`, then set
   **`BGG_CACHE_DIR=/data/bgg`**. Without a volume the disk cache is
   ephemeral, but the in-memory cache still works while the instance is up.

The app binds `0.0.0.0` and reads `PORT` from the environment (both
handled by the `start` script + Railway), so no extra networking config
is needed.
