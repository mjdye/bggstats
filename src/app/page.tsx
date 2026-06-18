import UserSearch from "@/components/UserSearch";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-2xl pt-20 text-center">
      <h1 className="text-4xl font-bold tracking-tight">
        Explore any BoardGameGeek collection
      </h1>
      <p className="mt-4 text-zinc-400">
        Enter a BGG username to browse their library, get game
        recommendations based on what they love and play most, and spot the
        shelf warmers they should probably sell.
      </p>
      <div className="mt-8">
        <UserSearch large />
      </div>
      <p className="mt-6 text-xs text-zinc-500">
        First lookup for a user can take up to a minute — BoardGameGeek
        builds collection exports on demand. After that, everything is
        cached and fast.
      </p>
      <div className="mt-16 grid gap-4 sm:grid-cols-3 text-left">
        {[
          {
            title: "📚 Library",
            body: "Full collection with ratings, plays, and BGG ranks.",
          },
          {
            title: "✨ Recommendations",
            body: "Games picked by matching mechanics, themes, and designers of their favorites.",
          },
          {
            title: "💸 Games to sell",
            body: "Owned games that were never played or haven't hit the table in over a year.",
          },
        ].map((f) => (
          <div
            key={f.title}
            className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
          >
            <h2 className="font-semibold">{f.title}</h2>
            <p className="mt-1 text-sm text-zinc-400">{f.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
