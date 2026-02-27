import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { movieService } from '@/services/movieService';

export const useMovieSearch = (query: string, page = 1) =>
  useQuery({
    queryKey: ['movie-search', query, page],
    queryFn: () => movieService.search(query, page),
    enabled: query.trim().length > 0,
    staleTime: 1000 * 60 * 30,
  });

export const useMovieDetails = (movieId: number | null) =>
  useQuery({
    queryKey: ['movie-details', movieId],
    queryFn: () => movieService.getDetails(movieId!),
    enabled: movieId !== null,
    staleTime: 1000 * 60 * 60 * 24,
  });

export const useTrendingMovies = (timeWindow: 'day' | 'week' = 'week') =>
  useQuery({
    queryKey: ['trending-movies', timeWindow],
    queryFn: () => movieService.getTrendingMovies(timeWindow),
    staleTime: 1000 * 60 * 60,
  });

export const useNowPlaying = (page = 1) =>
  useQuery({
    queryKey: ['now-playing', page],
    queryFn: () => movieService.getNowPlaying(page),
    staleTime: 1000 * 60 * 60,
  });

export const useUpcomingMovies = (page = 1) =>
  useQuery({
    queryKey: ['upcoming', page],
    queryFn: () => movieService.getUpcoming(page),
    staleTime: 1000 * 60 * 60,
  });

export const usePopularMovies = (page = 1) =>
  useQuery({
    queryKey: ['popular-movies', page],
    queryFn: () => movieService.getPopularMovies(page),
    staleTime: 1000 * 60 * 60 * 6,
  });

export const useMovieGenres = () =>
  useQuery({
    queryKey: ['movie-genres'],
    queryFn: movieService.getGenres,
    staleTime: 1000 * 60 * 60 * 24,
  });

export const useDiscoverMovies = (genreId: number | string | null, page = 1) =>
  useQuery({
    queryKey: ['discover-movies', genreId, page],
    queryFn: () => movieService.discoverMovies(genreId!, page),
    enabled: genreId !== null,
    staleTime: 1000 * 60 * 60,
  });

export const useMultiSearch = (query: string, page = 1) =>
  useQuery({
    queryKey: ['multi-search', query, page],
    queryFn: () => movieService.multiSearch(query, page),
    enabled: query.trim().length > 0,
    staleTime: 1000 * 60 * 30,
  });

export const useMovieReviews = (movieId: number | null) =>
  useQuery({
    queryKey: ['movie-reviews', movieId],
    queryFn: () => movieService.getReviews(movieId!),
    enabled: movieId !== null,
    staleTime: 1000 * 60 * 60 * 24,
  });

export const useTrendingTV = (timeWindow: 'day' | 'week' = 'week') =>
  useQuery({
    queryKey: ['trending-tv', timeWindow],
    queryFn: () => movieService.getTrendingTV(timeWindow),
    staleTime: 1000 * 60 * 60,
  });

export const usePopularTV = (page = 1) =>
  useQuery({
    queryKey: ['popular-tv', page],
    queryFn: () => movieService.getPopularTV(page),
    staleTime: 1000 * 60 * 60 * 6,
  });

export const useTVSearch = (query: string, page = 1) =>
  useQuery({
    queryKey: ['tv-search', query, page],
    queryFn: () => movieService.searchTV(query, page),
    enabled: query.trim().length > 0,
    staleTime: 1000 * 60 * 30,
  });

export const useFavoriteMovies = () =>
  useQuery({
    queryKey: ['favorite-movies'],
    queryFn: movieService.getFavoriteMovies,
    staleTime: 0,
  });

export const useAddFavoriteMovie = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (movieId: number | string) => movieService.addFavoriteMovie(movieId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['favorite-movies'] }),
  });
};

export const useDeleteFavoriteMovie = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (movieId: string) => movieService.deleteFavoriteMovie(movieId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['favorite-movies'] }),
  });
};

export const useTVDetails = (tvId: number | null) =>
  useQuery({
    queryKey: ['tv-details', tvId],
    queryFn: () => movieService.getTVDetails(tvId!),
    enabled: tvId !== null,
    staleTime: 1000 * 60 * 60 * 24,
  });

export const useTVGenres = () =>
  useQuery({
    queryKey: ['tv-genres'],
    queryFn: movieService.getTVGenres,
    staleTime: 1000 * 60 * 60 * 24,
  });

export const useDiscoverTV = (genreId: number | string | null, page = 1) =>
  useQuery({
    queryKey: ['discover-tv', genreId, page],
    queryFn: () => movieService.discoverTV(genreId!, page),
    enabled: genreId !== null,
    staleTime: 1000 * 60 * 60,
  });

export const useTVReviews = (tvId: number | null) =>
  useQuery({
    queryKey: ['tv-reviews', tvId],
    queryFn: () => movieService.getTVReviews(tvId!),
    enabled: tvId !== null,
    staleTime: 1000 * 60 * 60 * 24,
  });

export const useFavoriteTVShows = () =>
  useQuery({
    queryKey: ['favorite-tv'],
    queryFn: movieService.getFavoriteTVShows,
    staleTime: 0,
  });

export const useAddFavoriteTVShow = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (tvId: number | string) => movieService.addFavoriteTVShow(tvId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['favorite-tv'] }),
  });
};

export const useDeleteFavoriteTVShow = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (tvId: string) => movieService.deleteFavoriteTVShow(tvId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['favorite-tv'] }),
  });
};
