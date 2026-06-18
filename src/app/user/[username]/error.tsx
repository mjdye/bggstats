"use client";

export default function UserError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-md pt-12 text-center">
      <h2 className="text-xl font-semibold">Couldn&apos;t reach BoardGameGeek</h2>
      <p className="mt-2 text-sm text-zinc-400">
        BGG throttles requests aggressively and sometimes times out. Wait a
        few seconds and try again — results are cached once a fetch
        succeeds.
      </p>
      {error.message && (
        <p className="mt-2 text-xs text-zinc-600">{error.message}</p>
      )}
      <button
        onClick={reset}
        className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium hover:bg-indigo-500"
      >
        Try again
      </button>
    </div>
  );
}
