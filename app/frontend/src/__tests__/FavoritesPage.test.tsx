import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from './test-utils';
import FavoritesPage from '@/pages/FavoritesPage';
import { useFavorites, useDeleteFavorite, useUpdateFavorite } from '@/hooks/useActors';
import {
  useFavoriteMovies,
  useDeleteFavoriteMovie,
  useMovieDetails,
  useMovieReviews,
  useAddFavoriteMovie,
  useFavoriteTVShows,
  useDeleteFavoriteTVShow,
  useTVDetails,
  useTVReviews,
  useAddFavoriteTVShow,
} from '@/hooks/useMovies';

vi.mock('@/hooks/useActors');
vi.mock('@/hooks/useMovies');
vi.mock('react-hot-toast', () => ({
  default: { success: vi.fn(), error: vi.fn() },
  Toaster: () => null,
}));

const mockedUseFavorites = vi.mocked(useFavorites);
const mockedUseDeleteFavorite = vi.mocked(useDeleteFavorite);
const mockedUseUpdateFavorite = vi.mocked(useUpdateFavorite);
const mockedUseFavoriteMovies = vi.mocked(useFavoriteMovies);
const mockedUseDeleteFavoriteMovie = vi.mocked(useDeleteFavoriteMovie);
const mockedUseMovieDetails = vi.mocked(useMovieDetails);
const mockedUseMovieReviews = vi.mocked(useMovieReviews);
const mockedUseAddFavoriteMovie = vi.mocked(useAddFavoriteMovie);
const mockedUseFavoriteTVShows = vi.mocked(useFavoriteTVShows);
const mockedUseDeleteFavoriteTVShow = vi.mocked(useDeleteFavoriteTVShow);
const mockedUseTVDetails = vi.mocked(useTVDetails);
const mockedUseTVReviews = vi.mocked(useTVReviews);
const mockedUseAddFavoriteTVShow = vi.mocked(useAddFavoriteTVShow);

const stubQuery = { data: null, isLoading: false, error: null };
const stubMutation = { mutateAsync: vi.fn(), isPending: false };

describe('FavoritesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseFavorites.mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
    } as ReturnType<typeof useFavorites>);
    mockedUseDeleteFavorite.mockReturnValue(
      stubMutation as unknown as ReturnType<typeof useDeleteFavorite>,
    );
    mockedUseUpdateFavorite.mockReturnValue(
      stubMutation as unknown as ReturnType<typeof useUpdateFavorite>,
    );
    mockedUseFavoriteMovies.mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
    } as ReturnType<typeof useFavoriteMovies>);
    mockedUseDeleteFavoriteMovie.mockReturnValue(
      stubMutation as unknown as ReturnType<typeof useDeleteFavoriteMovie>,
    );
    mockedUseMovieDetails.mockReturnValue(stubQuery as ReturnType<typeof useMovieDetails>);
    mockedUseMovieReviews.mockReturnValue(stubQuery as ReturnType<typeof useMovieReviews>);
    mockedUseAddFavoriteMovie.mockReturnValue(
      stubMutation as unknown as ReturnType<typeof useAddFavoriteMovie>,
    );
    mockedUseFavoriteTVShows.mockReturnValue({
      data: [],
      isLoading: false,
      error: null,
    } as ReturnType<typeof useFavoriteTVShows>);
    mockedUseDeleteFavoriteTVShow.mockReturnValue(
      stubMutation as unknown as ReturnType<typeof useDeleteFavoriteTVShow>,
    );
    mockedUseTVDetails.mockReturnValue(stubQuery as ReturnType<typeof useTVDetails>);
    mockedUseTVReviews.mockReturnValue(stubQuery as ReturnType<typeof useTVReviews>);
    mockedUseAddFavoriteTVShow.mockReturnValue(
      stubMutation as unknown as ReturnType<typeof useAddFavoriteTVShow>,
    );
  });

  it('renders the Favorites heading', () => {
    render(<FavoritesPage />);
    expect(screen.getByRole('heading', { name: /favorites/i })).toBeInTheDocument();
  });

  it('shows a loading spinner while favorites are loading', () => {
    mockedUseFavorites.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    } as ReturnType<typeof useFavorites>);
    render(<FavoritesPage />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('shows empty state when there are no favorite actors', () => {
    render(<FavoritesPage />);
    expect(screen.getByText(/no favorite actors/i)).toBeInTheDocument();
  });

  it('shows an error alert when fetching favorites fails', () => {
    mockedUseFavorites.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('fetch failed'),
    } as ReturnType<typeof useFavorites>);
    render(<FavoritesPage />);
    expect(screen.getByText(/failed to load actors/i)).toBeInTheDocument();
  });

  it('renders the Movies tab button', () => {
    render(<FavoritesPage />);
    expect(screen.getByRole('button', { name: /movies/i })).toBeInTheDocument();
  });

  it('renders the TV Shows tab button', () => {
    render(<FavoritesPage />);
    expect(screen.getByRole('button', { name: /tv shows/i })).toBeInTheDocument();
  });
});
