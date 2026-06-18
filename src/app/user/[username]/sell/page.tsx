import type { Metadata } from "next";
import GameThumb from "@/components/GameThumb";
import { getShelfReport } from "@/lib/bgg/shelf";

export const metadata: Metadata = { title: "Games to sell" };

interface Props {
  params: Promise<{ username: string }>;
}

export default async function SellPage({ params }: Props) {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw);

  const report = await getShelfReport(username);

  if (report.ownedCount === 0) {
    return <p className="text-zinc-500">This user doesn&apos;t own any games.</p>;
  }

  if (report.noPlayData) {
    return (
      <p className="text-zinc-500">
        This user doesn&apos;t log plays on BGG, so we can&apos;t tell which
        of their {report.ownedCount} owned games are gathering dust.
      </p>
    );
  }

  const neverPlayed = report.warmers.filter((w) => w.reason === "never-played");
  const dormant = report.warmers.filter((w) => w.reason === "dormant");

  return (
    <div className="space-y-8">
      <p className="text-sm text-zinc-400">
        {report.warmers.length} of {report.ownedCount} owned games look like
        shelf warmers — never played, or not played in over a year. Maybe
        it&apos;s time to sell or trade them (or finally get them to the
        table).
      </p>

      {neverPlayed.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">
            🕸️ Never played ({neverPlayed.length})
          </h2>
          <WarmerList warmers={neverPlayed} />
        </section>
      )}

      {dormant.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">
            😴 Not played in over a year ({dormant.length})
          </h2>
          <WarmerList warmers={dormant} />
        </section>
      )}

      {report.warmers.length === 0 && (
        <p className="text-zinc-400">
          🎉 Nothing to sell — every owned game has been played within the
          last year.
        </p>
      )}
    </div>
  );
}

function WarmerList({
  warmers,
}: {
  warmers: Awaited<ReturnType<typeof getShelfReport>>["warmers"];
}) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {warmers.map(({ item, lastPlayed, monthsIdle, reason }) => (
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
              {reason === "never-played"
                ? `never played · owned${
                    item.rating !== null ? ` · rated ${item.rating}★` : ""
                  }`
                : lastPlayed
                  ? `last played ${lastPlayed} (${Math.floor(
                      monthsIdle ?? 0
                    )} months ago) · ${item.numPlays} plays`
                  : `no play logged in over ${Math.floor(
                      monthsIdle ?? 0
                    )} months · ${item.numPlays} plays total`}
            </div>
          </div>
          {item.rating !== null && item.rating >= 8 && (
            <span
              className="shrink-0 rounded bg-amber-900/50 px-2 py-0.5 text-[10px] text-amber-300"
              title="They rated this highly — maybe play it instead of selling it!"
            >
              keep? {item.rating}★
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
