export default function LoadingGames({ message }: { message: string }) {
  return (
    <div>
      <p className="mb-4 flex items-center gap-2 text-sm text-zinc-400">
        <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-zinc-600 border-t-indigo-500" />
        {message}
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <li
            key={i}
            className="flex animate-pulse items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-2"
          >
            <div className="h-12 w-12 rounded-md bg-zinc-800" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-2/3 rounded bg-zinc-800" />
              <div className="h-2 w-1/2 rounded bg-zinc-800" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
