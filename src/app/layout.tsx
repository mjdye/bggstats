import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "BGG Stats",
    template: "%s · BGG Stats",
  },
  description:
    "Explore BoardGameGeek collections, get recommendations, and find games to sell.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100">
        <header className="border-b border-zinc-800">
          <div className="mx-auto max-w-5xl px-4 py-3 flex items-center gap-3">
            <Link href="/" className="font-semibold text-lg tracking-tight">
              🎲 BGG Stats
            </Link>
            <span className="text-xs text-zinc-500">
              powered by the BoardGameGeek XML API
            </span>
          </div>
        </header>
        <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-6">
          {children}
        </main>
        <footer className="border-t border-zinc-800 py-4 text-center text-xs text-zinc-500">
          Data from{" "}
          <a
            href="https://boardgamegeek.com"
            className="underline hover:text-zinc-300"
          >
            BoardGameGeek
          </a>
          . Not affiliated with BGG.
        </footer>
      </body>
    </html>
  );
}
