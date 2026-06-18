export interface BggUser {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  avatar: string | null;
  yearRegistered: string;
  lastLogin: string;
  country: string;
}

export interface CollectionItem {
  id: number;
  name: string;
  yearPublished: number | null;
  thumbnail: string | null;
  image: string | null;
  numPlays: number;
  /** The user's own rating, if they rated it. */
  rating: number | null;
  /** Site-wide average rating. */
  averageRating: number | null;
  bggRank: number | null;
  owned: boolean;
  prevOwned: boolean;
  forTrade: boolean;
  wantToPlay: boolean;
  wishlist: boolean;
}

export interface Play {
  id: number;
  date: string; // YYYY-MM-DD
  quantity: number;
  gameId: number;
  gameName: string;
}

export interface Thing {
  id: number;
  name: string;
  type: string;
  yearPublished: number | null;
  thumbnail: string | null;
  image: string | null;
  description: string;
  minPlayers: number | null;
  maxPlayers: number | null;
  playingTime: number | null;
  weight: number | null;
  averageRating: number | null;
  bayesAverage: number | null;
  usersRated: number | null;
  bggRank: number | null;
  mechanics: string[];
  categories: string[];
  designers: string[];
}

export interface HotItem {
  id: number;
  rank: number;
  name: string;
  yearPublished: number | null;
  thumbnail: string | null;
}
