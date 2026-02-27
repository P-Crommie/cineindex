import { useState } from 'react';
import { Link } from 'react-router-dom';
import ActorGrid from '@/components/actors/ActorGrid';
import MovieDetailModal from '@/components/movies/MovieDetailModal';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorAlert from '@/components/shared/ErrorAlert';
import { useTrendingActors, usePopularActors } from '@/hooks/useActors';
import { useTrendingMovies, usePopularMovies } from '@/hooks/useMovies';

type Tab = 'trending-actors' | 'popular-actors' | 'trending-movies' | 'popular-movies';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

export default function DiscoverPage() {
  const [activeTab, setActiveTab] = useState<Tab>('trending-actors');
  const [popularActorsEnabled, setPopularActorsEnabled] = useState(false);
  const [trendingMoviesEnabled, setTrendingMoviesEnabled] = useState(false);
  const [popularMoviesEnabled, setPopularMoviesEnabled] = useState(false);
  const [selectedMovieId, setSelectedMovieId] = useState<number | null>(null);

  const trendingActors = useTrendingActors('week');
  const popularActors = usePopularActors(1);
  const trendingMovies = useTrendingMovies('week');
  const popularMovies = usePopularMovies(1);

  const handleTabClick = (tab: Tab) => {
    setActiveTab(tab);
    if (tab === 'popular-actors') setPopularActorsEnabled(true);
    if (tab === 'trending-movies') setTrendingMoviesEnabled(true);
    if (tab === 'popular-movies') setPopularMoviesEnabled(true);
  };

  return (
    <>
      <div className="pagetitle">
        <h1>Discover</h1>
        <nav>
          <ol className="breadcrumb">
            <li className="breadcrumb-item"><Link to="/">Home</Link></li>
            <li className="breadcrumb-item active">Discover</li>
          </ol>
        </nav>
      </div>

      <section className="section dashboard">
        <div className="row">
          <div className="col-lg-12">
            <div className="row">
              <div className="col-12">
                <ul className="nav nav-tabs nav-tabs-bordered" role="tablist">
                  <li className="nav-item" role="presentation">
                    <button
                      className={`nav-link ${activeTab === 'trending-actors' ? 'active' : ''}`}
                      onClick={() => handleTabClick('trending-actors')}
                    >
                      <i className="bi bi-graph-up me-1" />
                      Trending Actors
                    </button>
                  </li>
                  <li className="nav-item" role="presentation">
                    <button
                      className={`nav-link ${activeTab === 'popular-actors' ? 'active' : ''}`}
                      onClick={() => handleTabClick('popular-actors')}
                    >
                      <i className="bi bi-star me-1" />
                      Popular Actors
                    </button>
                  </li>
                  <li className="nav-item" role="presentation">
                    <button
                      className={`nav-link ${activeTab === 'trending-movies' ? 'active' : ''}`}
                      onClick={() => handleTabClick('trending-movies')}
                    >
                      <i className="bi bi-fire me-1" />
                      Trending Movies
                    </button>
                  </li>
                  <li className="nav-item" role="presentation">
                    <button
                      className={`nav-link ${activeTab === 'popular-movies' ? 'active' : ''}`}
                      onClick={() => handleTabClick('popular-movies')}
                    >
                      <i className="bi bi-trophy me-1" />
                      Popular Movies
                    </button>
                  </li>
                </ul>
              </div>

              <div className="tab-content pt-3 w-100">
                {activeTab === 'trending-actors' && (
                  <div>
                    {trendingActors.isLoading && <LoadingSpinner text="Loading trending actors..." />}
                    {trendingActors.error && (
                      <ErrorAlert message="Failed to load trending actors. Please try again later." />
                    )}
                    {trendingActors.data && <ActorGrid actors={trendingActors.data} />}
                  </div>
                )}

                {activeTab === 'popular-actors' && (
                  <div>
                    {popularActors.isLoading && popularActorsEnabled && (
                      <LoadingSpinner text="Loading popular actors..." />
                    )}
                    {popularActors.error && (
                      <ErrorAlert message="Failed to load popular actors. Please try again later." />
                    )}
                    {popularActors.data && <ActorGrid actors={popularActors.data.data} />}
                  </div>
                )}

                {activeTab === 'trending-movies' && (
                  <div>
                    {trendingMovies.isLoading && trendingMoviesEnabled && (
                      <LoadingSpinner text="Loading trending movies..." />
                    )}
                    {trendingMovies.error && (
                      <ErrorAlert message="Failed to load trending movies." />
                    )}
                    {trendingMovies.data && (
                      <div className="row g-3">
                        {trendingMovies.data.map((movie) => (
                          <div key={movie.id} className="col-xl-2 col-lg-3 col-md-4 col-sm-6">
                            <div
                              className="card h-100"
                              style={{ cursor: 'pointer' }}
                              onClick={() => setSelectedMovieId(movie.id)}
                            >
                              <img
                                src={movie.poster_path ? `${TMDB_IMG}${movie.poster_path}` : '/img/no-image.png'}
                                className="card-img-top"
                                alt={movie.title}
                                style={{ height: 220, objectFit: 'contain', backgroundColor: '#1a1a2e' }}
                              />
                              <div className="card-body p-2">
                                <p className="card-title mb-1 fw-semibold" style={{ fontSize: '0.82rem' }}>
                                  {movie.title}
                                </p>
                                {movie.vote_average != null && (
                                  <span className="badge bg-warning text-dark">
                                    <i className="bi bi-star-fill me-1" />
                                    {movie.vote_average.toFixed(1)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'popular-movies' && (
                  <div>
                    {popularMovies.isLoading && popularMoviesEnabled && (
                      <LoadingSpinner text="Loading popular movies..." />
                    )}
                    {popularMovies.error && (
                      <ErrorAlert message="Failed to load popular movies." />
                    )}
                    {popularMovies.data && (
                      <div className="row g-3">
                        {popularMovies.data.results.map((movie) => (
                          <div key={movie.id} className="col-xl-2 col-lg-3 col-md-4 col-sm-6">
                            <div
                              className="card h-100"
                              style={{ cursor: 'pointer' }}
                              onClick={() => setSelectedMovieId(movie.id)}
                            >
                              <img
                                src={movie.poster_path ? `${TMDB_IMG}${movie.poster_path}` : '/img/no-image.png'}
                                className="card-img-top"
                                alt={movie.title}
                                style={{ height: 220, objectFit: 'contain', backgroundColor: '#1a1a2e' }}
                              />
                              <div className="card-body p-2">
                                <p className="card-title mb-1 fw-semibold" style={{ fontSize: '0.82rem' }}>
                                  {movie.title}
                                </p>
                                {movie.vote_average != null && (
                                  <span className="badge bg-warning text-dark">
                                    <i className="bi bi-star-fill me-1" />
                                    {movie.vote_average.toFixed(1)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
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
