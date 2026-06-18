import LoadingGames from "@/components/LoadingGames";

export default function Loading() {
  return (
    <LoadingGames message="Fetching from BoardGameGeek — first load for a user can take up to a minute while BGG prepares their collection…" />
  );
}
