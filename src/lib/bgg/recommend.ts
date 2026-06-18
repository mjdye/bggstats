import { getCollection, getHotGames, getThings } from "./api";
import type { CollectionItem, Thing } from "./types";

/**
 * Content-based recommendations. The XML API2 has no "fans also like"
 * endpoint, so we build a taste profile (mechanics / categories /
 * designers) from the user's favorite and most-played games, then score
 * a candidate pool of acclaimed games plus the current BGG hotness list
 * against that profile.
 */

// Well-known, highly ranked games used as the evergreen candidate pool.
// All of these are cached for a week after first fetch.
const CANDIDATE_POOL: number[] = [
  224517, 161936, 174430, 342942, 233078, 167791, 220308, 162886, 237182,
  169786, 266192, 316554, 28720, 193738, 115746, 84876, 124361, 173346,
  31260, 199792, 312484, 183394, 164928, 230802, 295947, 163412, 178900,
  284083, 68448, 36218, 822, 13, 9209, 30549, 148228, 204583, 129622,
  2651, 12333, 3076, 521, 182028, 205637, 170216, 175914, 246900, 177736,
  291457, 251247, 192135, 205059, 244521, 256960, 295770, 366013, 266524,
  253344, 201808, 233867, 146021, 35677, 70323, 118048, 157354, 54043,
  148949, 128882, 2655, 73439, 102680, 42, 93, 18602, 120677, 126163,
  96848, 4098, 98778, 131357, 39856, 161970, 155821, 217372, 209010,
  262712, 269385, 359871, 373106, 397598, 350184, 317985, 276182, 199561,
  244522, 255984, 291453, 324856, 171623, 102794, 167355,
];

const WEIGHTS = { mechanic: 1.0, category: 0.55, designer: 1.4 };
const SEED_COUNT = 15;
const RESULT_COUNT = 12;

export interface Recommendation {
  game: Thing;
  score: number;
  /** Names of the user's games that drove this recommendation. */
  because: string[];
  sharedMechanics: string[];
}

export interface RecommendationResult {
  seeds: CollectionItem[];
  recommendations: Recommendation[];
}

function seedScore(item: CollectionItem): number {
  let score = 0;
  if (item.rating !== null && item.rating >= 7) score += (item.rating - 6) * 2;
  score += Math.log2(item.numPlays + 1);
  return score;
}

function featuresOf(thing: Thing): Map<string, number> {
  const features = new Map<string, number>();
  for (const m of thing.mechanics) features.set(`m:${m}`, WEIGHTS.mechanic);
  for (const c of thing.categories) features.set(`c:${c}`, WEIGHTS.category);
  for (const d of thing.designers) features.set(`d:${d}`, WEIGHTS.designer);
  return features;
}

export async function getRecommendations(
  username: string
): Promise<RecommendationResult> {
  const collection = await getCollection(username);

  const scored = collection
    .map((item) => ({ item, score: seedScore(item) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  // Users with no ratings or logged plays: fall back to their
  // highest-community-rated owned games as a proxy for taste.
  const seedsScored =
    scored.length >= 3
      ? scored.slice(0, SEED_COUNT)
      : collection
          .filter((i) => i.owned && i.averageRating !== null)
          .sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0))
          .slice(0, SEED_COUNT)
          .map((item) => ({ item, score: 1 }));

  if (seedsScored.length === 0) {
    return { seeds: [], recommendations: [] };
  }

  const ownedIds = new Set(collection.map((i) => i.id));
  const hot = await getHotGames().catch(() => []);
  const candidateIds = [...new Set([...CANDIDATE_POOL, ...hot.map((h) => h.id)])]
    .filter((id) => !ownedIds.has(id));

  const [seedThings, candidates] = [
    await getThings(seedsScored.map((s) => s.item.id)),
    await getThings(candidateIds),
  ];

  // Taste profile: feature -> accumulated weight across seeds.
  const maxSeedScore = seedsScored[0].score;
  const profile = new Map<string, number>();
  const seedFeatures = new Map<number, Map<string, number>>();
  for (const thing of seedThings) {
    const features = featuresOf(thing);
    seedFeatures.set(thing.id, features);
    const influence =
      (seedsScored.find((s) => s.item.id === thing.id)?.score ?? 1) /
      maxSeedScore;
    for (const [feature, weight] of features) {
      profile.set(feature, (profile.get(feature) ?? 0) + weight * influence);
    }
  }

  const recommendations: Recommendation[] = candidates
    .filter((c) => c.type === "boardgame")
    .map((candidate) => {
      const features = featuresOf(candidate);
      let score = 0;
      for (const feature of features.keys()) {
        score += profile.get(feature) ?? 0;
      }
      // Mild quality prior so a thematic match that's poorly rated
      // doesn't outrank a great game with slightly less overlap.
      score *= (candidate.bayesAverage ?? 5.5) / 7;

      const overlapWithSeed = (seedId: number) => {
        const sf = seedFeatures.get(seedId);
        if (!sf) return 0;
        let overlap = 0;
        for (const f of features.keys()) if (sf.has(f)) overlap++;
        return overlap;
      };
      const because = seedThings
        .map((s) => ({ name: s.name, overlap: overlapWithSeed(s.id) }))
        .filter((s) => s.overlap > 0)
        .sort((a, b) => b.overlap - a.overlap)
        .slice(0, 2)
        .map((s) => s.name);

      const profileMechanics = new Set(
        seedThings.flatMap((s) => s.mechanics)
      );
      const sharedMechanics = candidate.mechanics
        .filter((m) => profileMechanics.has(m))
        .slice(0, 3);

      return { game: candidate, score, because, sharedMechanics };
    })
    .filter((r) => r.score > 0 && r.because.length > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, RESULT_COUNT);

  return {
    seeds: seedsScored.map((s) => s.item),
    recommendations,
  };
}
