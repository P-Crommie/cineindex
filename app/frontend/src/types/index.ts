export interface Actor {
  id: number;
  name: string;
  profile_path: string | null;
  profile_url?: string;
  popularity?: number;
  known_for?: KnownForItem[];
}

export interface KnownForItem {
  id: number;
  title?: string;
  name?: string;
  media_type: string;
}

export interface ActorDetails extends Actor {
  biography?: string;
  birthday?: string;
  deathday?: string | null;
  place_of_birth?: string;
  known_for_department?: string;
  external_ids?: Record<string, string | null>;
}

export interface MovieCredit {
  _id?: string;
  actor_id?: string;
  movie_id?: string;
  id?: number;
  title: string;
  original_title?: string;
  character?: string;
  release_date?: string;
  vote_average?: number;
  poster_path?: string | null;
  overview?: string;
  media_type?: 'movie' | 'tv';
  episode_count?: number;
}

export interface FavoriteActor {
  _id: string;
  actor_data: {
    name: string;
    profile_path: string | null;
    popularity?: number;
    biography?: string;
    birthday?: string;
    place_of_birth?: string;
  };
  movie_credits: MovieCredit[];
  favorited_count: number;
  total_movies: number;
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
  order: number;
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

export interface WatchProvidersResult {
  link?: string;
  flatrate?: WatchProvider[];
  rent?: WatchProvider[];
  buy?: WatchProvider[];
}

export interface MovieReview {
  id: string;
  author: string;
  content: string;
  created_at: string;
  url: string;
}

export interface Genre {
  id: number;
  name: string;
}

export interface TVShow {
  id: number;
  name: string;
  overview?: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  genres?: Genre[];
  poster_url?: string;
}

export interface TVSearchResponse {
  results: TVShow[];
  page: number;
  total_pages: number;
  total_results: number;
}

export interface TVCredit {
  id: number;
  name: string;
  character?: string;
  first_air_date?: string;
  vote_average?: number;
  poster_path?: string | null;
  episode_count?: number;
}

export interface ActorFilmography {
  movie_credits: { cast: MovieCredit[]; crew: MovieCredit[] };
  tv_credits: { cast: TVCredit[]; crew: TVCredit[] };
}

export interface MultiSearchResult {
  id: number;
  media_type: 'movie' | 'tv' | 'person';
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  profile_path?: string | null;
  poster_url?: string;
  profile_url?: string;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
}

export interface MultiSearchResponse {
  results: MultiSearchResult[];
  page: number;
  total_pages: number;
  total_results?: number;
}

export interface FavoriteMovie {
  _id: string;
  movie_data: {
    title: string;
    poster_path: string | null;
    backdrop_path?: string | null;
    release_date?: string;
    vote_average?: number;
    vote_count?: number;
    overview?: string;
    runtime?: number;
    genres?: Genre[];
  };
  created_at: string;
}

export interface TVDetails extends TVShow {
  number_of_seasons?: number;
  number_of_episodes?: number;
  status?: string;
  tagline?: string;
  credits?: { cast: CastMember[] };
  recommendations?: { results: TVShow[] };
  'watch/providers'?: { results: Record<string, WatchProvidersResult> };
}

export interface FavoriteTVShow {
  _id: string;
  tv_data: {
    name: string;
    poster_path: string | null;
    backdrop_path?: string | null;
    first_air_date?: string;
    vote_average?: number;
    vote_count?: number;
    overview?: string;
    genres?: Genre[];
    number_of_seasons?: number;
  };
  created_at: string;
}

export interface Movie {
  id: number;
  title: string;
  original_title?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average?: number;
  vote_count?: number;
  runtime?: number;
  genres?: Genre[];
  budget?: number;
  revenue?: number;
  tagline?: string;
  credits?: { cast: CastMember[] };
  recommendations?: { results: Movie[] };
  'watch/providers'?: { results: Record<string, WatchProvidersResult> };
}

export interface MovieSearchResponse {
  results: Movie[];
  page: number;
  total_pages: number;
  total_results: number;
}

export interface ActorImage {
  file_path: string;
  url: string;
  original_url: string;
  width?: number;
  height?: number;
  vote_average?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  cached?: boolean;
}
