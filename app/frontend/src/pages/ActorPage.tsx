import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorAlert from '@/components/shared/ErrorAlert';
import ImageGallery from '@/components/actors/ImageGallery';
import MovieDetailModal from '@/components/movies/MovieDetailModal';
import { useActorDetails, useActorFilmography, useAddFavorite } from '@/hooks/useActors';
import type { MovieCredit, TVCredit } from '@/types';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

type FilmTab = 'movies' | 'tv' | 'images';

function MovieCreditCard({ credit, onView }: { credit: MovieCredit; onView: (id: number) => void }) {
  const year = credit.release_date?.slice(0, 4) ?? '—';
  return (
    <div className="col-xl-2 col-lg-3 col-md-4 col-sm-6 mb-3">
      <div className="card h-100" style={{ cursor: 'pointer' }} onClick={() => credit.id && onView(credit.id)}>
        <img
          src={credit.poster_path ? `${TMDB_IMG}${credit.poster_path}` : '/img/no-image.png'}
          className="card-img-top"
          alt={credit.title}
          style={{ height: 200, objectFit: 'contain', backgroundColor: '#1a1a2e' }}
        />
        <div className="card-body p-2">
          <p className="card-title mb-0 fw-semibold" style={{ fontSize: '0.8rem', lineHeight: 1.3 }}>
            {credit.title}
          </p>
          {credit.character && (
            <p className="card-text text-muted mb-0" style={{ fontSize: '0.72rem' }}>
              as {credit.character}
            </p>
          )}
          <p className="card-text text-muted mb-0" style={{ fontSize: '0.72rem' }}>{year}</p>
        </div>
      </div>
    </div>
  );
}

function TVCreditCard({ credit }: { credit: TVCredit }) {
  const year = credit.first_air_date?.slice(0, 4) ?? '—';
  return (
    <div className="col-xl-2 col-lg-3 col-md-4 col-sm-6 mb-3">
      <div className="card h-100">
        <img
          src={credit.poster_path ? `${TMDB_IMG}${credit.poster_path}` : '/img/no-image.png'}
          className="card-img-top"
          alt={credit.name}
          style={{ height: 200, objectFit: 'contain', backgroundColor: '#1a1a2e' }}
        />
        <div className="card-body p-2">
          <p className="card-title mb-0 fw-semibold" style={{ fontSize: '0.8rem', lineHeight: 1.3 }}>
            {credit.name}
          </p>
          {credit.character && (
            <p className="card-text text-muted mb-0" style={{ fontSize: '0.72rem' }}>
              as {credit.character}
            </p>
          )}
          {credit.episode_count != null && (
            <p className="card-text text-muted mb-0" style={{ fontSize: '0.72rem' }}>
              {credit.episode_count} ep · {year}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ActorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<FilmTab>('movies');
  const [selectedMovieId, setSelectedMovieId] = useState<number | null>(null);
  const [bioExpanded, setBioExpanded] = useState(false);

  const { data: actor, isLoading, error } = useActorDetails(id ?? null);
  const { data: filmography } = useActorFilmography(id ?? null);
  const addFavorite = useAddFavorite();

  const handleSaveFavorite = async () => {
    if (!actor || !id) return;
    try {
      await addFavorite.mutateAsync({ actorId: id, name: actor.name });
      toast.success(`${actor.name} saved to favorites!`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message.toLowerCase().includes('already')
          ? `${actor.name} is already in favorites.`
          : `Failed to save ${actor.name}.`;
      toast.error(msg);
    }
  };

  const bioLimit = 500;
  const bio = actor?.biography ?? '';
  const bioTruncated = bio.length > bioLimit && !bioExpanded;

  const movieCast = filmography?.movie_credits.cast ?? [];
  const tvCast = filmography?.tv_credits.cast ?? [];

  // Sort by release_date desc (movies), first_air_date desc (tv)
  const sortedMovies = [...movieCast].sort((a, b) =>
    (b.release_date ?? '').localeCompare(a.release_date ?? '')
  );
  const sortedTV = [...tvCast].sort((a, b) =>
    (b.first_air_date ?? '').localeCompare(a.first_air_date ?? '')
  );

  return (
    <>
      <div className="pagetitle">
        <h1>{actor?.name ?? 'Actor'}</h1>
        <nav>
          <ol className="breadcrumb">
            <li className="breadcrumb-item"><Link to="/">Home</Link></li>
            <li className="breadcrumb-item active">{actor?.name ?? 'Actor Details'}</li>
          </ol>
        </nav>
      </div>

      <section className="section">
        <button className="btn btn-sm btn-outline-secondary mb-3" onClick={() => navigate(-1)}>
          <i className="bi bi-arrow-left me-1" />
          Back
        </button>

        {isLoading && <LoadingSpinner text="Loading actor details..." />}
        {error && <ErrorAlert message="Failed to load actor details." />}

        {actor && (
          <>
            <div className="row mb-4">
              {/* Left: profile photo */}
              <div className="col-md-3 mb-3">
                <img
                  src={actor.profile_path ? `${TMDB_IMG}${actor.profile_path}` : '/img/no-image.png'}
                  className="img-fluid rounded shadow"
                  alt={actor.name}
                />

                {/* External links */}
                {actor.external_ids && (
                  <div className="mt-3 d-flex flex-wrap gap-2">
                    {actor.external_ids.imdb_id && (
                      <a
                        href={`https://www.imdb.com/name/${actor.external_ids.imdb_id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-sm btn-warning"
                      >
                        <i className="bi bi-film me-1" />IMDb
                      </a>
                    )}
                    {actor.external_ids.instagram_id && (
                      <a
                        href={`https://www.instagram.com/${actor.external_ids.instagram_id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-sm btn-danger"
                      >
                        <i className="bi bi-instagram me-1" />Instagram
                      </a>
                    )}
                    {actor.external_ids.twitter_id && (
                      <a
                        href={`https://twitter.com/${actor.external_ids.twitter_id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-sm btn-info"
                      >
                        <i className="bi bi-twitter-x me-1" />Twitter
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Right: details */}
              <div className="col-md-9">
                <div className="d-flex align-items-center gap-3 mb-1">
                  <h2 className="mb-0">{actor.name}</h2>
                  <button
                    className="btn btn-outline-danger btn-sm"
                    onClick={handleSaveFavorite}
                    disabled={addFavorite.isPending}
                  >
                    {addFavorite.isPending ? (
                      <span className="spinner-border spinner-border-sm me-1" />
                    ) : (
                      <i className="bi bi-heart me-1" />
                    )}
                    Save to Favorites
                  </button>
                </div>

                {actor.known_for_department && (
                  <p className="text-muted mb-2">
                    <i className="bi bi-briefcase me-1" />
                    {actor.known_for_department}
                  </p>
                )}

                <div className="mb-3 d-flex flex-wrap gap-3">
                  {actor.birthday && (
                    <span>
                      <i className="bi bi-calendar me-1 text-muted" />
                      <strong>Born:</strong> {actor.birthday}
                    </span>
                  )}
                  {actor.deathday && (
                    <span>
                      <i className="bi bi-calendar-x me-1 text-muted" />
                      <strong>Died:</strong> {actor.deathday}
                    </span>
                  )}
                  {actor.place_of_birth && (
                    <span>
                      <i className="bi bi-geo-alt me-1 text-muted" />
                      {actor.place_of_birth}
                    </span>
                  )}
                </div>

                {bio && (
                  <>
                    <h5>Biography</h5>
                    <p style={{ whiteSpace: 'pre-line' }}>
                      {bioTruncated ? bio.slice(0, bioLimit) + '…' : bio}
                    </p>
                    {bio.length > bioLimit && (
                      <button
                        className="btn btn-sm btn-link p-0"
                        onClick={() => setBioExpanded(!bioExpanded)}
                      >
                        {bioExpanded ? 'Show less' : 'Read more'}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Tabs */}
            <ul className="nav nav-tabs nav-tabs-bordered mb-3" role="tablist">
              <li className="nav-item">
                <button
                  className={`nav-link ${activeTab === 'movies' ? 'active' : ''}`}
                  onClick={() => setActiveTab('movies')}
                >
                  <i className="bi bi-film me-1" />
                  Movies ({sortedMovies.length})
                </button>
              </li>
              <li className="nav-item">
                <button
                  className={`nav-link ${activeTab === 'tv' ? 'active' : ''}`}
                  onClick={() => setActiveTab('tv')}
                >
                  <i className="bi bi-tv me-1" />
                  TV Shows ({sortedTV.length})
                </button>
              </li>
              <li className="nav-item">
                <button
                  className={`nav-link ${activeTab === 'images' ? 'active' : ''}`}
                  onClick={() => setActiveTab('images')}
                >
                  <i className="bi bi-images me-1" />
                  Photos
                </button>
              </li>
            </ul>

            {activeTab === 'movies' && (
              <div className="row">
                {sortedMovies.length === 0 && (
                  <p className="text-muted">No movie credits found.</p>
                )}
                {sortedMovies.map((credit) => (
                  <MovieCreditCard
                    key={`${credit.id}-${credit.character}`}
                    credit={credit}
                    onView={setSelectedMovieId}
                  />
                ))}
              </div>
            )}

            {activeTab === 'tv' && (
              <div className="row">
                {sortedTV.length === 0 && (
                  <p className="text-muted">No TV credits found.</p>
                )}
                {sortedTV.map((credit) => (
                  <TVCreditCard
                    key={`${credit.id}-${credit.character}`}
                    credit={credit}
                  />
                ))}
              </div>
            )}

            {activeTab === 'images' && id && (
              <ImageGallery actorId={id} />
            )}
          </>
        )}
      </section>

      <MovieDetailModal
        movieId={selectedMovieId}
        onClose={() => setSelectedMovieId(null)}
        onNavigate={setSelectedMovieId}
      />
    </>
  );
}
