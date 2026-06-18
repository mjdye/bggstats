import LoadingGames from "@/components/LoadingGames";

export default function Loading() {
  return (
    <LoadingGames message="Building recommendations — analyzing favorite games and comparing mechanics, themes, and designers. The first run makes several BGG requests and can take a minute…" />
  );
}
