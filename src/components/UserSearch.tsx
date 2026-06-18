"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function UserSearch({ large = false }: { large?: boolean }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [navigating, setNavigating] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) return;
    setNavigating(true);
    router.push(`/user/${encodeURIComponent(trimmed)}`);
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <input
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="BGG username, e.g. Aldie"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className={`flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-4 text-zinc-100 placeholder-zinc-500 outline-none focus:border-indigo-500 ${
          large ? "py-3 text-lg" : "py-2 text-sm"
        }`}
      />
      <button
        type="submit"
        disabled={navigating || !username.trim()}
        className={`rounded-lg bg-indigo-600 font-medium hover:bg-indigo-500 disabled:opacity-50 ${
          large ? "px-6 py-3 text-lg" : "px-4 py-2 text-sm"
        }`}
      >
        {navigating ? "Loading…" : "Look up"}
      </button>
    </form>
  );
}
