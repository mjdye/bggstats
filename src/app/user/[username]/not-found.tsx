import Link from "next/link";

export default function UserNotFound() {
  return (
    <div className="mx-auto max-w-md pt-12 text-center">
      <h2 className="text-xl font-semibold">User not found</h2>
      <p className="mt-2 text-sm text-zinc-400">
        BoardGameGeek doesn&apos;t know that username. Check the spelling —
        BGG usernames are case-insensitive but must match exactly otherwise.
      </p>
      <Link
        href="/"
        className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium hover:bg-indigo-500"
      >
        Search again
      </Link>
    </div>
  );
}
