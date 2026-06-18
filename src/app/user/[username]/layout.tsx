import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import UserTabs from "@/components/UserTabs";
import { getUser, BggError } from "@/lib/bgg/api";

interface Props {
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}

export async function generateMetadata({
  params,
}: Pick<Props, "params">): Promise<Metadata> {
  const { username } = await params;
  return { title: decodeURIComponent(username) };
}

export default async function UserLayout({ children, params }: Props) {
  const { username: raw } = await params;
  const username = decodeURIComponent(raw);

  let user;
  try {
    user = await getUser(username);
  } catch (err) {
    if (err instanceof BggError && err.status === undefined) notFound();
    throw err;
  }
  if (!user) notFound();

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        {user.avatar ? (
          <Image
            src={user.avatar}
            alt={user.name}
            width={56}
            height={56}
            className="h-14 w-14 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-zinc-800 text-2xl">
            👤
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold">
            {user.name}
            {(user.firstName || user.lastName) && (
              <span className="ml-2 text-base font-normal text-zinc-400">
                {[user.firstName, user.lastName].filter(Boolean).join(" ")}
              </span>
            )}
          </h1>
          <p className="text-sm text-zinc-500">
            {[
              user.yearRegistered && `BGG member since ${user.yearRegistered}`,
              user.country,
              user.lastLogin && `last seen ${user.lastLogin}`,
            ]
              .filter(Boolean)
              .join(" · ")}
            {" · "}
            <a
              href={`https://boardgamegeek.com/user/${encodeURIComponent(user.name)}`}
              className="underline hover:text-zinc-300"
              target="_blank"
              rel="noreferrer"
            >
              view on BGG
            </a>
          </p>
        </div>
      </div>
      <UserTabs username={user.name} />
      <div className="pt-6">{children}</div>
    </div>
  );
}
