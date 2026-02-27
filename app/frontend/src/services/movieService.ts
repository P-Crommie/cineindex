import api from './api';
import type {
  Movie,
  MovieSearchResponse,
  ApiResponse,
  Genre,
  MultiSearchResponse,
  MovieReview,
  FavoriteMovie,
  TVShow,
  TVSearchResponse,
  TVDetails,
  FavoriteTVShow,
} from '@/types';

export const movieService = {
  search: async (query: string, page = 1, year?: string): Promise<MovieSearchResponse> => {
    const params = new URLSearchParams({ query, page: String(page) });
    if (year) params.set('year', year);
    const { data } = await api.get<ApiResponse<MovieSearchResponse>>(
      `/api/v1/movies/search?${params}`
    );
    return data.data;
  },

  getDetails: async (movieId: number): Promise<Movie> => {
    const { data } = await api.get<ApiResponse<Movie>>(`/api/v1/movies/${movieId}`);
    return data.data;
  },

  getTrendingMovies: async (timeWindow: 'day' | 'week' = 'week'): Promise<Movie[]> => {
    const { data } = await api.get<ApiResponse<Movie[]>>(
      `/api/v1/trending/movies?time_window=${timeWindow}`
    );
    return data.data;
  },

  getNowPlaying: async (page = 1): Promise<MovieSearchResponse> => {
    const { data } = await api.get<ApiResponse<MovieSearchResponse>>(
      `/api/v1/movies/now-playing?page=${page}`
    );
    return data.data;
  },

  getUpcoming: async (page = 1): Promise<MovieSearchResponse> => {
    const { data } = await api.get<ApiResponse<MovieSearchResponse>>(
      `/api/v1/movies/upcoming?page=${page}`
    );
    return data.data;
  },

  getPopularMovies: async (page = 1): Promise<MovieSearchResponse> => {
    const { data } = await api.get<ApiResponse<MovieSearchResponse>>(
      `/api/v1/movies/popular?page=${page}`
    );
    return data.data;
  },

  getGenres: async (): Promise<Genre[]> => {
    const { data } = await api.get<ApiResponse<Genre[]>>('/api/v1/genres/movies');
    return data.data;
  },

  discoverMovies: async (genreId: number | string, page = 1): Promise<MovieSearchResponse> => {
    const { data } = await api.get<ApiResponse<MovieSearchResponse>>(
      `/api/v1/discover/movies?genre_id=${genreId}&page=${page}`
    );
    return data.data;
  },

  multiSearch: async (query: string, page = 1): Promise<MultiSearchResponse> => {
    const { data } = await api.get<ApiResponse<MultiSearchResponse>>(
      `/api/v1/search/multi?query=${encodeURIComponent(query)}&page=${page}`
    );
    return data.data;
  },

  getReviews: async (movieId: number): Promise<MovieReview[]> => {
    const { data } = await api.get<ApiResponse<MovieReview[]>>(
      `/api/v1/movies/${movieId}/reviews`
    );
    return data.data;
  },

  getTrendingTV: async (timeWindow: 'day' | 'week' = 'week'): Promise<TVShow[]> => {
    const { data } = await api.get<ApiResponse<TVShow[]>>(
      `/api/v1/trending/tv?time_window=${timeWindow}`
    );
    return data.data;
  },

  getPopularTV: async (page = 1): Promise<TVSearchResponse> => {
    const { data } = await api.get<ApiResponse<TVSearchResponse>>(
      `/api/v1/tv/popular?page=${page}`
    );
    return data.data;
  },

  searchTV: async (query: string, page = 1): Promise<TVSearchResponse> => {
    const params = new URLSearchParams({ query, page: String(page) });
    const { data } = await api.get<ApiResponse<TVSearchResponse>>(
      `/api/v1/tv/search?${params}`
    );
    return data.data;
  },

  getFavoriteMovies: async (): Promise<FavoriteMovie[]> => {
    const { data } = await api.get<ApiResponse<FavoriteMovie[]>>('/movies');
    return data.data;
  },

  addFavoriteMovie: async (movieId: number | string): Promise<string> => {
    const { data } = await api.post<{ success: boolean; movie_id: string }>('/movies', {
      movie_id: movieId,
    });
    return data.movie_id;
  },

  deleteFavoriteMovie: async (movieId: string): Promise<void> => {
    await api.delete(`/movies/${movieId}`);
  },

  getTVDetails: async (tvId: number): Promise<TVDetails> => {
    const { data } = await api.get<ApiResponse<TVDetails>>(`/api/v1/tv/${tvId}`);
    return data.data;
  },

  getTVGenres: async (): Promise<Genre[]> => {
    const { data } = await api.get<ApiResponse<Genre[]>>('/api/v1/genres/tv');
    return data.data;
  },

  discoverTV: async (genreId: number | string, page = 1): Promise<TVSearchResponse> => {
    const { data } = await api.get<ApiResponse<TVSearchResponse>>(
      `/api/v1/discover/tv?genre_id=${genreId}&page=${page}`
    );
    return data.data;
  },

  getTVReviews: async (tvId: number): Promise<MovieReview[]> => {
    const { data } = await api.get<ApiResponse<MovieReview[]>>(`/api/v1/tv/${tvId}/reviews`);
    return data.data;
  },

  getFavoriteTVShows: async (): Promise<FavoriteTVShow[]> => {
    const { data } = await api.get<ApiResponse<FavoriteTVShow[]>>('/tv-shows');
    return data.data;
  },

  addFavoriteTVShow: async (tvId: number | string): Promise<string> => {
    const { data } = await api.post<{ success: boolean; tv_id: string }>('/tv-shows', {
      tv_id: tvId,
    });
    return data.tv_id;
  },

  deleteFavoriteTVShow: async (tvId: string): Promise<void> => {
    await api.delete(`/tv-shows/${tvId}`);
  },
};
