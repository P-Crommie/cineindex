import { useState } from 'react';
import { Link } from 'react-router-dom';
import MovieCard from '@/components/movies/MovieCard';
import MovieDetailModal from '@/components/movies/MovieDetailModal';
import GenreFilter from '@/components/movies/GenreFilter';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorAlert from '@/components/shared/ErrorAlert';
import EmptyState from '@/components/shared/EmptyState';
import {
  useMovieSearch,
  useMovieGenres,
  useDiscoverMovies,
  useNowPlaying,
  useUpcomingMovies,
} from '@/hooks/useMovies';

type BrowseTab = 'now-playing' | 'upcoming';

export default function MoviesPage() {
  const [inputValue, setInputValue] = useState('');
  const [query, setQuery] = useState('');
  const [selectedMovieId, setSelectedMovieId] = useState<number | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);
  const [browseTab, setBrowseTab] = useState<BrowseTab>('now-playing');

  const { data: searchData, isLoading: searchLoading, error: searchError } = useMovieSearch(query);
  const { data: genres } = useMovieGenres();
  const { data: discoverData, isLoading: discoverLoading, error: discoverError } = useDiscoverMovies(selectedGenre);
  const { data: nowPlayingData, isLoading: nowPlayingLoading } = useNowPlaying(1);
  const { data: upcomingData, isLoading: upcomingLoading } = useUpcomingMovies(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (trimmed) {
      setQuery(trimmed);
      setSelectedGenre(null);
    }
  };

  const handleGenreSelect = (genreId: number | null) => {
    setSelectedGenre(genreId);
    setQuery('');
    setInputValue('');
  };

  const isSearchActive = query.length > 0;
  const isGenreActive = selectedGenre !== null;
  const isBrowseMode = !isSearchActive && !isGenreActive;

  const searchMovies = searchData?.results ?? [];
  const discoverMovies = discoverData?.results ?? [];
  const nowPlayingMovies = nowPlayingData?.results ?? [];
  const upcomingMovies = upcomingData?.results ?? [];

  return (
    <>
      <div className="pagetitle">
        <h1>Movies</h1>
        <nav>
          <ol className="breadcrumb">
            <li className="breadcrumb-item"><Link to="/">Home</Link></li>
            <li className="breadcrumb-item active">Movies</li>
          </ol>
        </nav>
      </div>

      <section className="section dashboard">
        <div className="row">
          <div className="col-lg-12">
            <div className="row">
              {/* Search bar */}
              <div className="col-12 mb-3">
                <div className="card">
                  <div className="card-body">
                    <h5 className="card-title">Search Movies</h5>
                    <form className="row g-3" onSubmit={handleSubmit}>
                      <div className="col-md-10">
                        <input
                          type="text"
                          className="form-control"
                          value={inputValue}
                          onChange={(e) => setInputValue(e.target.value)}
                          placeholder="Enter movie title..."
                        />
                      </div>
                      <div className="col-md-2">
                        <button type="submit" className="btn btn-primary w-100">
                          <i className="bi bi-search me-1" />
                          Search
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>

              {/* Genre filter */}
              {genres && genres.length > 0 && (
                <div className="col-12 mb-3">
                  <GenreFilter
                    genres={genres}
                    selected={selectedGenre}
                    onSelect={handleGenreSelect}
                  />
                </div>
              )}

              {/* Results */}
              <div className="col-12">
                {/* Search results */}
                {isSearchActive && (
                  <>
                    {searchLoading && <LoadingSpinner text="Searching movies..." />}
                    {searchError && <ErrorAlert message="Failed to search movies. Please try again." />}
                    {!searchLoading && !searchError && searchMovies.length === 0 && (
                      <EmptyState message="No movies found. Try a different search term." icon="bi-film" />
                    )}
                    {searchMovies.length > 0 && (
                      <div className="row">
                        {searchMovies.map((movie) => (
                          <MovieCard key={movie.id} movie={movie} onViewDetails={setSelectedMovieId} />
                        ))}
                      </div>
                    )}
                  </>
                )}

                {/* Genre discover results */}
                {isGenreActive && (
                  <>
                    {discoverLoading && <LoadingSpinner text="Loading movies..." />}
                    {discoverError && <ErrorAlert message="Failed to load movies." />}
                    {discoverMovies.length > 0 && (
                      <div className="row">
                        {discoverMovies.map((movie) => (
                          <MovieCard key={movie.id} movie={movie} onViewDetails={setSelectedMovieId} />
                        ))}
                      </div>
                    )}
                  </>
                )}

                {/* Browse mode: now playing / upcoming tabs */}
                {isBrowseMode && (
                  <>
                    <ul className="nav nav-tabs nav-tabs-bordered mb-3" role="tablist">
                      <li className="nav-item" role="presentation">
                        <button
                          className={`nav-link ${browseTab === 'now-playing' ? 'active' : ''}`}
                          onClick={() => setBrowseTab('now-playing')}
                        >
                          <i className="bi bi-play-circle me-1" />
                          Now Playing
                        </button>
                      </li>
                      <li className="nav-item" role="presentation">
                        <button
                          className={`nav-link ${browseTab === 'upcoming' ? 'active' : ''}`}
                          onClick={() => setBrowseTab('upcoming')}
                        >
                          <i className="bi bi-calendar-event me-1" />
                          Upcoming
                        </button>
                      </li>
                    </ul>

                    {browseTab === 'now-playing' && (
                      <>
                        {nowPlayingLoading && <LoadingSpinner text="Loading now playing..." />}
                        {nowPlayingMovies.length > 0 && (
                          <div className="row">
                            {nowPlayingMovies.map((movie) => (
                              <MovieCard key={movie.id} movie={movie} onViewDetails={setSelectedMovieId} />
                            ))}
                          </div>
                        )}
                      </>
                    )}

                    {browseTab === 'upcoming' && (
                      <>
                        {upcomingLoading && <LoadingSpinner text="Loading upcoming movies..." />}
                        {upcomingMovies.length > 0 && (
                          <div className="row">
                            {upcomingMovies.map((movie) => (
                              <MovieCard key={movie.id} movie={movie} onViewDetails={setSelectedMovieId} />
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <MovieDetailModal
        movieId={selectedMovieId}
        onClose={() => setSelectedMovieId(null)}
        onNavigate={setSelectedMovieId}
      />
    </>
  );
}
