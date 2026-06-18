import type { Metadata } from "next";
import Link from "next/link";
import GameThumb from "@/components/GameThumb";
import { getCollection } from "@/lib/bgg/api";

export const metadata: Metadata = { title: "Collection" };

interface Props {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ sort?: string; filter?: string }>;
}

const SORTS: Record<
  string,
  { label: string; compare: (a: SortableItem, b: SortableItem) => number }
> = {
  name: { label: "Name", compare: (a, b) => a.name.localeCompare(b.name) },
  rating: {
    label: "Your rating",
    compare: (a, b) => (b.rating ?? -1) - (a.rating ?? -1),
  },
  plays: { label: "Plays", compare: (a, b) => b.numPlays - a.numPlays },
  rank: {
    label: "BGG rank",
    compare: (a, b) => (a.bggRank ?? Infinity) - (b.bggRank ?? Infinity),
  },
};

interface SortableItem {
  name: string;
  rating: number | null;
  numPlays: number;
  bggRank: number | null;
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const [{ username: raw }, { sort = "rating", filter = "owned" }] =
    await Promise.all([params, searchParams]);
  const username = decodeURIComponent(raw);

  const collection = await getCollection(username);
  const items = (
    filter === "all" ? collection : collection.filter((i) => i.owned)
  ).sort((SORTS[sort] ?? SORTS.rating).compare);

  const linkBase = `/user/${encodeURIComponent(username)}/collection`;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <span className="text-zinc-400">
          {items.length} games {filter === "all" ? "in collection" : "owned"}
        </span>
        <span className="flex items-center gap-2">
          <span className="text-zinc-500">Show:</span>
          {[
            { value: "owned", label: "Owned" },
            { value: "all", label: "Everything" },
          ].map((f) => (
            <Link
              key={f.value}
              href={`${linkBase}?filter=${f.value}&sort=${sort}`}
              className={
                filter === f.value
                  ? "font-semibold text-indigo-400"
                  : "text-zinc-400 hover:text-zinc-200"
              }
            >
              {f.label}
            </Link>
          ))}
        </span>
        <span className="flex items-center gap-2">
          <span className="text-zinc-500">Sort by:</span>
          {Object.entries(SORTS).map(([key, s]) => (
            <Link
              key={key}
              href={`${linkBase}?filter=${filter}&sort=${key}`}
              className={
                sort === key
                  ? "font-semibold text-indigo-400"
                  : "text-zinc-400 hover:text-zinc-200"
              }
            >
              {s.label}
            </Link>
          ))}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-zinc-500">No games found.</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-2"
            >
              <GameThumb src={item.thumbnail} alt={item.name} size={48} />
              <div className="min-w-0 flex-1">
                <a
                  href={`https://boardgamegeek.com/boardgame/${item.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate text-sm font-medium hover:underline"
                >
                  {item.name}
                  {item.yearPublished && (
                    <span className="ml-1 font-normal text-zinc-500">
                      ({item.yearPublished})
                    </span>
                  )}
                </a>
                <div className="text-xs text-zinc-500">
                  {[
                    item.rating !== null && `you: ${item.rating}★`,
                    item.averageRating !== null &&
                      `avg: ${item.averageRating.toFixed(1)}`,
                    item.bggRank !== null && `rank #${item.bggRank}`,
                    `${item.numPlays} plays`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </div>
              </div>
              {!item.owned && (
                <span className="shrink-0 rounded bg-zinc-800 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-400">
                  {item.prevOwned
                    ? "prev owned"
                    : item.wishlist
                      ? "wishlist"
                      : item.forTrade
                        ? "for trade"
                        : "not owned"}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
