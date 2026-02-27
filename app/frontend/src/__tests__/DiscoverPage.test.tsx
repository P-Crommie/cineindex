import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from './test-utils';
import userEvent from '@testing-library/user-event';
import DiscoverPage from '@/pages/DiscoverPage';
import { useTrendingActors, usePopularActors } from '@/hooks/useActors';
import {
  useTrendingMovies,
  usePopularMovies,
  useMovieDetails,
  useMovieReviews,
  useAddFavoriteMovie,
} from '@/hooks/useMovies';

vi.mock('@/hooks/useActors');
vi.mock('@/hooks/useMovies');

const mockedUseTrending = vi.mocked(useTrendingActors);
const mockedUsePopular = vi.mocked(usePopularActors);
const mockedUseTrendingMovies = vi.mocked(useTrendingMovies);
const mockedUsePopularMovies = vi.mocked(usePopularMovies);
const mockedUseMovieDetails = vi.mocked(useMovieDetails);
const mockedUseMovieReviews = vi.mocked(useMovieReviews);
const mockedUseAddFavoriteMovie = vi.mocked(useAddFavoriteMovie);

const stubQuery = { data: null, isLoading: false, error: null };
const stubMutation = { mutateAsync: vi.fn(), isPending: false };

describe('DiscoverPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseTrending.mockReturnValue(stubQuery as ReturnType<typeof useTrendingActors>);
    mockedUsePopular.mockReturnValue(stubQuery as ReturnType<typeof usePopularActors>);
    mockedUseTrendingMovies.mockReturnValue(stubQuery as ReturnType<typeof useTrendingMovies>);
    mockedUsePopularMovies.mockReturnValue(stubQuery as ReturnType<typeof usePopularMovies>);
    mockedUseMovieDetails.mockReturnValue(stubQuery as ReturnType<typeof useMovieDetails>);
    mockedUseMovieReviews.mockReturnValue(stubQuery as ReturnType<typeof useMovieReviews>);
    mockedUseAddFavoriteMovie.mockReturnValue(stubMutation as unknown as ReturnType<typeof useAddFavoriteMovie>);
  });

  it('renders the Discover heading', () => {
    render(<DiscoverPage />);
    expect(screen.getByRole('heading', { name: /^discover$/i })).toBeInTheDocument();
  });

  it('has the Trending Actors tab active by default', () => {
    render(<DiscoverPage />);
    const trendingTab = screen.getByRole('button', { name: /trending actors/i });
    expect(trendingTab).toHaveClass('active');
  });

  it('does not have Popular Actors tab active by default', () => {
    render(<DiscoverPage />);
    const popularTab = screen.getByRole('button', { name: /popular actors/i });
    expect(popularTab).not.toHaveClass('active');
  });

  it('switches the Popular Actors tab to active on click', async () => {
    const user = userEvent.setup();
    render(<DiscoverPage />);
    const popularTab = screen.getByRole('button', { name: /popular actors/i });
    await user.click(popularTab);
    expect(popularTab).toHaveClass('active');
  });

  it('deactivates the Trending Actors tab after switching to Popular Actors', async () => {
    const user = userEvent.setup();
    render(<DiscoverPage />);
    await user.click(screen.getByRole('button', { name: /popular actors/i }));
    expect(screen.getByRole('button', { name: /trending actors/i })).not.toHaveClass('active');
  });

  it('shows a loading spinner while trending actors data is loading', () => {
    mockedUseTrending.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
    } as ReturnType<typeof useTrendingActors>);
    render(<DiscoverPage />);
    expect(screen.getByText(/loading trending actors/i)).toBeInTheDocument();
  });

  it('shows an error when trending actors fetch fails', () => {
    mockedUseTrending.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('network error'),
    } as ReturnType<typeof useTrendingActors>);
    render(<DiscoverPage />);
    expect(screen.getByText(/failed to load trending actors/i)).toBeInTheDocument();
  });
});
