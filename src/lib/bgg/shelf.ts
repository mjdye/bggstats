import { getCollection, getPlays } from "./api";
import type { CollectionItem } from "./types";

/**
 * "Games you should sell" — owned games that haven't hit the table in a
 * long time. Uses the collection's logged-play counts plus the user's
 * recent play history to work out when each owned game was last played.
 */

const DORMANT_MONTHS = 12;

export interface ShelfWarmer {
  item: CollectionItem;
  /** YYYY-MM-DD of the most recent logged play, if we found one. */
  lastPlayed: string | null;
  monthsIdle: number | null;
  reason: "never-played" | "dormant";
}

export interface ShelfReport {
  warmers: ShelfWarmer[];
  ownedCount: number;
  /** True if the user appears not to log plays at all. */
  noPlayData: boolean;
  /** Oldest play date we fetched; absence from history only proves
   *  "not played since" this date when history was truncated. */
  historySince: string | null;
}

function monthsBetween(isoDate: string, now: Date): number {
  const then = new Date(isoDate + "T00:00:00");
  return (now.getTime() - then.getTime()) / (1000 * 60 * 60 * 24 * 30.44);
}

export async function getShelfReport(username: string): Promise<ShelfReport> {
  const [collection, plays] = await Promise.all([
    getCollection(username),
    getPlays(username),
  ]);

  const owned = collection.filter((i) => i.owned);
  const noPlayData =
    plays.length === 0 && owned.every((i) => i.numPlays === 0);

  const lastPlayedByGame = new Map<number, string>();
  for (const play of plays) {
    if (!play.date) continue;
    const existing = lastPlayedByGame.get(play.gameId);
    if (!existing || play.date > existing) {
      lastPlayedByGame.set(play.gameId, play.date);
    }
  }
  const historySince =
    plays.length > 0
      ? plays.reduce((min, p) => (p.date && p.date < min ? p.date : min), "9999")
      : null;

  const now = new Date();
  const warmers: ShelfWarmer[] = [];

  for (const item of owned) {
    if (item.numPlays === 0) {
      warmers.push({
        item,
        lastPlayed: null,
        monthsIdle: null,
        reason: "never-played",
      });
      continue;
    }

    const lastPlayed = lastPlayedByGame.get(item.id) ?? null;
    if (lastPlayed) {
      const monthsIdle = monthsBetween(lastPlayed, now);
      if (monthsIdle >= DORMANT_MONTHS) {
        warmers.push({ item, lastPlayed, monthsIdle, reason: "dormant" });
      }
    } else if (historySince && monthsBetween(historySince, now) >= DORMANT_MONTHS) {
      // Played at some point, but not within the fetched history window,
      // and that window already spans the dormancy threshold.
      warmers.push({
        item,
        lastPlayed: null,
        monthsIdle: monthsBetween(historySince, now),
        reason: "dormant",
      });
    }
  }

  warmers.sort((a, b) => {
    if (a.reason !== b.reason) return a.reason === "never-played" ? -1 : 1;
    return (b.monthsIdle ?? Infinity) - (a.monthsIdle ?? Infinity) || 0;
  });

  return { warmers, ownedCount: owned.length, noPlayData, historySince };
}
