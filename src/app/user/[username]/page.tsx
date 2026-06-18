import Link from "next/link";
import GameThumb from "@/components/GameThumb";
import { getCollection, getPlays } from "@/lib/bgg/api";

interface Props {
  params: Promise<{ username: string }>;
}

export default async function OverviewPage({ params }: Props) {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw);

  const [collection, recentPlays] = await Promise.all([
    getCollection(username),
    getPlays(username, { maxPages: 1 }),
  ]);

  const owned = collection.filter((i) => i.owned);
  const rated = collection.filter((i) => i.rating !== null);
  const totalPlays = collection.reduce((sum, i) => sum + i.numPlays, 0);
  const avgRating =
    rated.length > 0
      ? rated.reduce((sum, i) => sum + (i.rating ?? 0), 0) / rated.length
      : null;

  const topRated = [...rated]
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 5);
  const mostPlayed = [...collection]
    .filter((i) => i.numPlays > 0)
    .sort((a, b) => b.numPlays - a.numPlays)
    .slice(0, 5);

  const stats = [
    { label: "Games owned", value: owned.length },
    { label: "In collection", value: collection.length },
    { label: "Logged plays", value: totalPlays },
    {
      label: "Avg. rating given",
      value: avgRating !== null ? avgRating.toFixed(1) : "—",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
          >
            <div className="text-2xl font-bold">{s.value}</div>
            <div className="text-xs text-zinc-400">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <section>
          <h2 className="mb-3 font-semibold">⭐ Highest rated</h2>
          <GameList
            items={topRated.map((i) => ({
              ...i,
              detail: `rated ${i.rating}`,
            }))}
            empty="No rated games."
          />
        </section>
        <section>
          <h2 className="mb-3 font-semibold">🔁 Most played</h2>
          <GameList
            items={mostPlayed.map((i) => ({
              ...i,
              detail: `${i.numPlays} plays`,
            }))}
            empty="No logged plays."
          />
        </section>
      </div>

      {recentPlays.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">🕐 Recent plays</h2>
          <ul className="divide-y divide-zinc-800 rounded-xl border border-zinc-800">
            {recentPlays.slice(0, 8).map((play) => (
              <li
                key={play.id}
                className="flex items-center justify-between px-4 py-2 text-sm"
              >
                <span>{play.gameName}</span>
                <span className="text-zinc-500">
                  {play.date}
                  {play.quantity > 1 && ` ×${play.quantity}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-sm text-zinc-500">
        Browse the{" "}
        <Link
          href={`/user/${encodeURIComponent(username)}/collection`}
          className="text-indigo-400 underline"
        >
          full collection
        </Link>
        , see{" "}
        <Link
          href={`/user/${encodeURIComponent(username)}/recommendations`}
          className="text-indigo-400 underline"
        >
          recommendations
        </Link>
        , or find{" "}
        <Link
          href={`/user/${encodeURIComponent(username)}/sell`}
          className="text-indigo-400 underline"
        >
          games to sell
        </Link>
        .
      </p>
    </div>
  );
}

function GameList({
  items,
  empty,
}: {
  items: {
    id: number;
    name: string;
    thumbnail: string | null;
    yearPublished: number | null;
    detail: string;
  }[];
  empty: string;
}) {
  if (items.length === 0) {
    return <p className="text-sm text-zinc-500">{empty}</p>;
  }
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-2"
        >
          <GameThumb src={item.thumbnail} alt={item.name} size={40} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">
              {item.name}
              {item.yearPublished && (
                <span className="ml-1 text-zinc-500">
                  ({item.yearPublished})
                </span>
              )}
            </div>
          </div>
          <div className="shrink-0 text-sm text-zinc-400">{item.detail}</div>
        </li>
      ))}
    </ul>
  );
}
