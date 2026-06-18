import LoadingGames from "@/components/LoadingGames";

export default function Loading() {
  return (
    <LoadingGames message="Checking play history against the collection — fetching logged plays from BoardGameGeek…" />
  );
}
