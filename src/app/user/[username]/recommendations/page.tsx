import type { Metadata } from "next";
import GameThumb from "@/components/GameThumb";
import { getRecommendations } from "@/lib/bgg/recommend";

export const metadata: Metadata = { title: "Recommendations" };

interface Props {
  params: Promise<{ username: string }>;
}

export default async function RecommendationsPage({ params }: Props) {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw);

  const { seeds, recommendations } = await getRecommendations(username);

  if (recommendations.length === 0) {
    return (
      <p className="text-zinc-500">
        Not enough collection data to build recommendations — this user has
        no rated, played, or owned games we can learn from.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-zinc-400">
        Based on the mechanics, themes, and designers of{" "}
        <span className="text-zinc-200">
          {seeds
            .slice(0, 5)
            .map((s) => s.name)
            .join(", ")}
        </span>
        {seeds.length > 5 && ` and ${seeds.length - 5} more favorites`}.
        Games already in the collection are excluded.
      </p>

      <ul className="grid gap-4 md:grid-cols-2">
        {recommendations.map((rec, index) => (
          <li
            key={rec.game.id}
            className="flex gap-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
          >
            <GameThumb src={rec.game.thumbnail} alt={rec.game.name} size={72} />
            <div className="min-w-0 flex-1">
              <a
                href={`https://boardgamegeek.com/boardgame/${rec.game.id}`}
                target="_blank"
                rel="noreferrer"
                className="font-semibold hover:underline"
              >
                {index + 1}. {rec.game.name}
                {rec.game.yearPublished && (
                  <span className="ml-1 font-normal text-zinc-500">
                    ({rec.game.yearPublished})
                  </span>
                )}
              </a>
              <div className="mt-0.5 text-xs text-zinc-500">
                {[
                  rec.game.averageRating !== null &&
                    `★ ${rec.game.averageRating.toFixed(1)}`,
                  rec.game.bggRank !== null && `BGG rank #${rec.game.bggRank}`,
                  rec.game.playingTime && `${rec.game.playingTime} min`,
                  rec.game.minPlayers &&
                    rec.game.maxPlayers &&
                    `${rec.game.minPlayers}–${rec.game.maxPlayers} players`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
              {rec.because.length > 0 && (
                <p className="mt-1.5 text-sm text-zinc-300">
                  Because they like{" "}
                  <span className="text-indigo-400">
                    {rec.because.join(" and ")}
                  </span>
                </p>
              )}
              {rec.sharedMechanics.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {rec.sharedMechanics.map((m) => (
                    <span
                      key={m}
                      className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
