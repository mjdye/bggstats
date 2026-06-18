import { bggRequest, BggError } from "./client";
import type { BggUser, CollectionItem, HotItem, Play, Thing } from "./types";

/**
 * Typed wrappers around the BGG XML API2 endpoints, with per-endpoint
 * cache TTLs. Everything here is defensive about shape: fast-xml-parser
 * output varies with how many children an element has.
 */

const HOUR = 60 * 60 * 1000;
const TTL = {
  user: 24 * HOUR,
  collection: 6 * HOUR,
  plays: 6 * HOUR,
  thing: 7 * 24 * HOUR, // game metadata barely changes
  hot: 12 * HOUR,
};

/* eslint-disable @typescript-eslint/no-explicit-any */

function asArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function num(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  const n = Number(typeof value === "object" ? (value as any).value : value);
  return Number.isFinite(n) ? n : null;
}

function attrValue(node: any): string {
  if (node === undefined || node === null) return "";
  if (typeof node === "object") return String(node.value ?? node.text ?? "");
  return String(node);
}

export async function getUser(username: string): Promise<BggUser | null> {
  const data: any = await bggRequest("user", { name: username }, TTL.user);
  const user = data?.user;
  if (!user?.id) return null;
  return {
    id: String(user.id),
    name: String(user.name ?? username),
    firstName: attrValue(user.firstname),
    lastName: attrValue(user.lastname),
    avatar:
      attrValue(user.avatarlink) && attrValue(user.avatarlink) !== "N/A"
        ? attrValue(user.avatarlink)
        : null,
    yearRegistered: attrValue(user.yearregistered),
    lastLogin: attrValue(user.lastlogin),
    country: attrValue(user.country),
  };
}

export async function getCollection(
  username: string
): Promise<CollectionItem[]> {
  const data: any = await bggRequest(
    "collection",
    {
      username,
      stats: 1,
      excludesubtype: "boardgameexpansion",
    },
    TTL.collection
  );

  return asArray(data?.items?.item).map((item: any): CollectionItem => {
    const status = item.status ?? {};
    const stats = item.stats ?? {};
    const ratingNode = stats.rating ?? {};
    const userRating = num(ratingNode.value);
    const ranks = asArray(ratingNode.ranks?.rank).find(
      (r: any) => r.name === "boardgame"
    );
    const nameNode = asArray(item.name)[0];
    return {
      id: Number(item.objectid),
      name: attrValue(nameNode) || String(nameNode?.text ?? ""),
      yearPublished: num(item.yearpublished),
      thumbnail: item.thumbnail ? String(item.thumbnail) : null,
      image: item.image ? String(item.image) : null,
      numPlays: num(item.numplays) ?? 0,
      rating: userRating,
      averageRating: num(ratingNode.average),
      bggRank: ranks && ranks.value !== "Not Ranked" ? num(ranks.value) : null,
      owned: status.own === "1",
      prevOwned: status.prevowned === "1",
      forTrade: status.fortrade === "1",
      wantToPlay: status.wanttoplay === "1",
      wishlist: status.wishlist === "1",
    };
  });
}

/**
 * Fetches logged plays, newest first. BGG pages 100 at a time; we cap
 * the number of pages to keep request volume sane.
 */
export async function getPlays(
  username: string,
  options: { minDate?: string; maxPages?: number } = {}
): Promise<Play[]> {
  const maxPages = options.maxPages ?? 12;
  const plays: Play[] = [];

  for (let page = 1; page <= maxPages; page++) {
    const data: any = await bggRequest(
      "plays",
      { username, page, mindate: options.minDate, subtype: "boardgame" },
      TTL.plays
    );
    const pageItems = asArray(data?.plays?.play);
    for (const play of pageItems) {
      const game = asArray(play.item)[0];
      if (!game) continue;
      plays.push({
        id: Number(play.id),
        date: String(play.date ?? ""),
        quantity: num(play.quantity) ?? 1,
        gameId: Number(game.objectid),
        gameName: String(game.name ?? ""),
      });
    }
    if (pageItems.length < 100) break;
  }
  return plays;
}

/** Fetches full game details, batching up to 20 ids per request. */
export async function getThings(ids: number[]): Promise<Thing[]> {
  const unique = [...new Set(ids)];
  const things: Thing[] = [];

  for (let i = 0; i < unique.length; i += 20) {
    const batch = unique.slice(i, i + 20);
    const data: any = await bggRequest(
      "thing",
      { id: batch.join(","), stats: 1 },
      TTL.thing
    );
    for (const item of asArray(data?.items?.item)) {
      const names = asArray(item.name);
      const primary = names.find((n: any) => n.type === "primary") ?? names[0];
      const links = asArray(item.link);
      const byType = (type: string) =>
        links.filter((l: any) => l.type === type).map((l: any) => String(l.value));
      const ratings = item.statistics?.ratings ?? {};
      const rank = asArray(ratings.ranks?.rank).find(
        (r: any) => r.name === "boardgame"
      );
      things.push({
        id: Number(item.id),
        name: attrValue(primary),
        type: String(item.type ?? "boardgame"),
        yearPublished: num(item.yearpublished),
        thumbnail: item.thumbnail ? String(item.thumbnail) : null,
        image: item.image ? String(item.image) : null,
        description: String(item.description ?? ""),
        minPlayers: num(item.minplayers),
        maxPlayers: num(item.maxplayers),
        playingTime: num(item.playingtime),
        weight: num(ratings.averageweight),
        averageRating: num(ratings.average),
        bayesAverage: num(ratings.bayesaverage),
        usersRated: num(ratings.usersrated),
        bggRank:
          rank && rank.value !== "Not Ranked" ? num(rank.value) : null,
        mechanics: byType("boardgamemechanic"),
        categories: byType("boardgamecategory"),
        designers: byType("boardgamedesigner"),
      });
    }
  }
  return things;
}

export async function getHotGames(): Promise<HotItem[]> {
  const data: any = await bggRequest("hot", { type: "boardgame" }, TTL.hot);
  return asArray(data?.items?.item).map((item: any) => ({
    id: Number(item.id),
    rank: Number(item.rank),
    name: attrValue(asArray(item.name)[0]),
    yearPublished: num(asArray(item.yearpublished)[0]),
    thumbnail: attrValue(item.thumbnail) || null,
  }));
}

export { BggError };
