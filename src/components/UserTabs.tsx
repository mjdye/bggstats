"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { segment: "", label: "Overview" },
  { segment: "collection", label: "Collection" },
  { segment: "recommendations", label: "Recommendations" },
  { segment: "sell", label: "Games to sell" },
];

export default function UserTabs({ username }: { username: string }) {
  const pathname = usePathname();
  const base = `/user/${encodeURIComponent(username)}`;

  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-zinc-800">
      {TABS.map((tab) => {
        const href = tab.segment ? `${base}/${tab.segment}` : base;
        const active = pathname === href;
        return (
          <Link
            key={tab.label}
            href={href}
            className={`whitespace-nowrap rounded-t-lg px-4 py-2 text-sm font-medium ${
              active
                ? "border-b-2 border-indigo-500 text-indigo-400"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
