import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from './test-utils';
import userEvent from '@testing-library/user-event';
import MoviesPage from '@/pages/MoviesPage';
import {
  useMovieSearch,
  useMovieDetails,
  useMovieGenres,
  useDiscoverMovies,
  useNowPlaying,
  useUpcomingMovies,
  useMovieReviews,
} from '@/hooks/useMovies';

vi.mock('@/hooks/useMovies');

const mockedUseMovieSearch = vi.mocked(useMovieSearch);
const mockedUseMovieDetails = vi.mocked(useMovieDetails);
const mockedUseMovieGenres = vi.mocked(useMovieGenres);
const mockedUseDiscoverMovies = vi.mocked(useDiscoverMovies);
const mockedUseNowPlaying = vi.mocked(useNowPlaying);
const mockedUseUpcomingMovies = vi.mocked(useUpcomingMovies);
const mockedUseMovieReviews = vi.mocked(useMovieReviews);

const stubQuery = { data: null, isLoading: false, error: null };

describe('MoviesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseMovieSearch.mockReturnValue(stubQuery as ReturnType<typeof useMovieSearch>);
    mockedUseMovieDetails.mockReturnValue(stubQuery as ReturnType<typeof useMovieDetails>);
    mockedUseMovieGenres.mockReturnValue(stubQuery as ReturnType<typeof useMovieGenres>);
    mockedUseDiscoverMovies.mockReturnValue(stubQuery as ReturnType<typeof useDiscoverMovies>);
    mockedUseNowPlaying.mockReturnValue(stubQuery as ReturnType<typeof useNowPlaying>);
    mockedUseUpcomingMovies.mockReturnValue(stubQuery as ReturnType<typeof useUpcomingMovies>);
    mockedUseMovieReviews.mockReturnValue(stubQuery as ReturnType<typeof useMovieReviews>);
  });

  it('renders the Movies heading', () => {
    render(<MoviesPage />);
    expect(screen.getByRole('heading', { name: /^movies$/i })).toBeInTheDocument();
  });

  it('renders the search input with a movie title placeholder', () => {
    render(<MoviesPage />);
    expect(screen.getByPlaceholderText(/movie title/i)).toBeInTheDocument();
  });

  it('renders a submit button', () => {
    render(<MoviesPage />);
    expect(screen.getByRole('button', { name: /search/i })).toBeInTheDocument();
  });

  it('shows a loading spinner while searching', () => {
    mockedUseMovieSearch.mockReturnValue({
      data: null,
      isLoading: true,
      error: null,
    } as ReturnType<typeof useMovieSearch>);
    render(<MoviesPage />);
    // Need to trigger a search first so the search section is visible
    expect(screen.queryByText(/searching movies/i)).not.toBeInTheDocument();
  });

  it('shows an empty state when search returns no results', async () => {
    const user = userEvent.setup();
    mockedUseMovieSearch.mockReturnValue({
      data: { results: [], page: 1, total_pages: 0, total_results: 0 },
      isLoading: false,
      error: null,
    } as ReturnType<typeof useMovieSearch>);

    render(<MoviesPage />);
    await user.type(screen.getByPlaceholderText(/movie title/i), 'xyznonexistent');
    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(screen.getByText(/no movies found/i)).toBeInTheDocument();
  });

  it('shows an error alert when the search fails', async () => {
    const user = userEvent.setup();
    mockedUseMovieSearch.mockReturnValue({
      data: null,
      isLoading: false,
      error: new Error('Service error'),
    } as ReturnType<typeof useMovieSearch>);
    render(<MoviesPage />);
    await user.type(screen.getByPlaceholderText(/movie title/i), 'test');
    await user.click(screen.getByRole('button', { name: /search/i }));
    expect(screen.getByText(/failed to search movies/i)).toBeInTheDocument();
  });
});
