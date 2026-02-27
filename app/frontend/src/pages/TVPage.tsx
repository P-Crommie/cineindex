import { useState } from 'react';
import { Link } from 'react-router-dom';
import TVGrid from '@/components/tv/TVGrid';
import TVDetailModal from '@/components/tv/TVDetailModal';
import GenreFilter from '@/components/movies/GenreFilter';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorAlert from '@/components/shared/ErrorAlert';
import EmptyState from '@/components/shared/EmptyState';
import { useTrendingTV, usePopularTV, useTVSearch, useTVGenres, useDiscoverTV } from '@/hooks/useMovies';

type TVTab = 'trending' | 'popular' | 'search';

export default function TVPage() {
  const [activeTab, setActiveTab] = useState<TVTab>('trending');
  const [popularEnabled, setPopularEnabled] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [query, setQuery] = useState('');
  const [selectedTVId, setSelectedTVId] = useState<number | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<number | null>(null);

  const trending = useTrendingTV('week');
  const popular = usePopularTV(1);
  const search = useTVSearch(query);
  const { data: genres } = useTVGenres();
  const discover = useDiscoverTV(selectedGenre);

  const handlePopularTabClick = () => {
    setActiveTab('popular');
    setPopularEnabled(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (trimmed) {
      setQuery(trimmed);
      setSelectedGenre(null);
    }
  };

  const handleGenreSelect = (id: number | null) => {
    setSelectedGenre(id);
    if (id !== null) setQuery('');
  };

  const searchResults = search.data?.results ?? [];
  const discoverResults = discover.data?.results ?? [];
  const showDiscoverInTab = selectedGenre !== null && activeTab !== 'search';

  return (
    <>
      <div className="pagetitle">
        <h1>TV Shows</h1>
        <nav>
          <ol className="breadcrumb">
            <li className="breadcrumb-item"><Link to="/">Home</Link></li>
            <li className="breadcrumb-item active">TV</li>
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
                      className={`nav-link ${activeTab === 'trending' ? 'active' : ''}`}
                      onClick={() => setActiveTab('trending')}
                    >
                      <i className="bi bi-graph-up me-1" />
                      Trending
                    </button>
                  </li>
                  <li className="nav-item" role="presentation">
                    <button
                      className={`nav-link ${activeTab === 'popular' ? 'active' : ''}`}
                      onClick={handlePopularTabClick}
                    >
                      <i className="bi bi-star me-1" />
                      Popular
                    </button>
                  </li>
                  <li className="nav-item" role="presentation">
                    <button
                      className={`nav-link ${activeTab === 'search' ? 'active' : ''}`}
                      onClick={() => setActiveTab('search')}
                    >
                      <i className="bi bi-search me-1" />
                      Search
                    </button>
                  </li>
                </ul>
              </div>

              <div className="tab-content pt-3 w-100">
                {activeTab !== 'search' && genres && genres.length > 0 && (
                  <div className="mb-3">
                    <p className="small text-muted mb-2">Filter by genre:</p>
                    <GenreFilter
                      genres={genres}
                      selected={selectedGenre}
                      onSelect={handleGenreSelect}
                    />
                  </div>
                )}

                {activeTab === 'trending' && (
                  <div>
                    {showDiscoverInTab ? (
                      <>
                        {discover.isLoading && <LoadingSpinner text="Loading TV shows..." />}
                        {discover.error && <ErrorAlert message="Failed to load TV shows for this genre." />}
                        {discoverResults.length === 0 && !discover.isLoading && !discover.error && (
                          <EmptyState message="No TV shows found for this genre." icon="bi-tv" />
                        )}
                        {discoverResults.length > 0 && (
                          <TVGrid shows={discoverResults} onViewDetails={setSelectedTVId} />
                        )}
                      </>
                    ) : (
                      <>
                        {trending.isLoading && <LoadingSpinner text="Loading trending TV shows..." />}
                        {trending.error && <ErrorAlert message="Failed to load trending TV shows." />}
                        {trending.data && (
                          <TVGrid shows={trending.data} onViewDetails={setSelectedTVId} />
                        )}
                      </>
                    )}
                  </div>
                )}

                {activeTab === 'popular' && (
                  <div>
                    {showDiscoverInTab ? (
                      <>
                        {discover.isLoading && <LoadingSpinner text="Loading TV shows..." />}
                        {discover.error && <ErrorAlert message="Failed to load TV shows for this genre." />}
                        {discoverResults.length === 0 && !discover.isLoading && !discover.error && (
                          <EmptyState message="No TV shows found for this genre." icon="bi-tv" />
                        )}
                        {discoverResults.length > 0 && (
                          <TVGrid shows={discoverResults} onViewDetails={setSelectedTVId} />
                        )}
                      </>
                    ) : (
                      <>
                        {popular.isLoading && popularEnabled && (
                          <LoadingSpinner text="Loading popular TV shows..." />
                        )}
                        {popular.error && <ErrorAlert message="Failed to load popular TV shows." />}
                        {popular.data && (
                          <TVGrid shows={popular.data.results} onViewDetails={setSelectedTVId} />
                        )}
                      </>
                    )}
                  </div>
                )}

                {activeTab === 'search' && (
                  <div>
                    <div className="card mb-4">
                      <div className="card-body">
                        <h5 className="card-title">Search TV Shows</h5>
                        <form className="row g-3" onSubmit={handleSubmit}>
                          <div className="col-md-10">
                            <input
                              type="text"
                              className="form-control"
                              value={inputValue}
                              onChange={(e) => setInputValue(e.target.value)}
                              placeholder="Enter TV show title..."
                              required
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

                    {search.isLoading && <LoadingSpinner text="Searching..." />}
                    {search.error && <ErrorAlert message="Failed to search TV shows." />}
                    {!search.isLoading && !search.error && query && searchResults.length === 0 && (
                      <EmptyState message="No TV shows found. Try a different search term." icon="bi-tv" />
                    )}
                    {searchResults.length > 0 && (
                      <TVGrid shows={searchResults} onViewDetails={setSelectedTVId} />
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <TVDetailModal
        tvId={selectedTVId}
        onClose={() => setSelectedTVId(null)}
        onNavigate={setSelectedTVId}
      />
    </>
  );
}
