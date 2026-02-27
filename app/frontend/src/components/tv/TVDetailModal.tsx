import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from 'react-bootstrap';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorAlert from '@/components/shared/ErrorAlert';
import CastSection from '@/components/movies/CastSection';
import WatchProviders from '@/components/movies/WatchProviders';
import ReviewSection from '@/components/movies/ReviewSection';
import { useTVDetails, useTVReviews, useAddFavoriteTVShow } from '@/hooks/useMovies';
import toast from 'react-hot-toast';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const TMDB_ORIGINAL = 'https://image.tmdb.org/t/p/original';

interface Props {
  tvId: number | null;
  onClose: () => void;
  onNavigate?: (id: number) => void;
}

export default function TVDetailModal({ tvId, onClose, onNavigate }: Props) {
  const navigate = useNavigate();
  const { data: show, isLoading, error } = useTVDetails(tvId);
  const { data: reviews } = useTVReviews(tvId);
  const addFavorite = useAddFavoriteTVShow();
  const [saveStatus, setSaveStatus] = useState<'idle' | 'loading' | 'saved' | 'exists'>('idle');

  const handleSave = async () => {
    if (!show) return;
    setSaveStatus('loading');
    try {
      await addFavorite.mutateAsync(show.id);
      setSaveStatus('saved');
      toast.success(`${show.name} added to favorites!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('already exists')) {
        setSaveStatus('exists');
      } else {
        setSaveStatus('idle');
        toast.error('Failed to save TV show.');
      }
    }
  };

  const handleCastClick = (actorId: number) => {
    onClose();
    navigate(`/actor/${actorId}`);
  };

  return (
    <Modal show={tvId !== null} onHide={onClose} size="lg" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title>{show?.name ?? 'TV Show Details'}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {isLoading && <LoadingSpinner text="Loading TV show details..." size="sm" />}
        {error && <ErrorAlert message="Failed to load TV show details. Please try again." />}
        {show && (
          <>
            {show.backdrop_path && (
              <img
                src={`${TMDB_ORIGINAL}${show.backdrop_path}`}
                className="img-fluid rounded mb-3"
                alt={show.name}
              />
            )}
            <div className="row">
              <div className="col-md-4">
                <img
                  src={show.poster_path ? `${TMDB_IMG}${show.poster_path}` : '/img/no-image.png'}
                  className="img-fluid rounded"
                  alt={show.name}
                />
                <button
                  className={`btn w-100 mt-2 ${saveStatus === 'saved' || saveStatus === 'exists' ? 'btn-success' : 'btn-outline-primary'}`}
                  onClick={handleSave}
                  disabled={saveStatus === 'loading' || saveStatus === 'saved' || saveStatus === 'exists'}
                >
                  {saveStatus === 'loading' && <span className="spinner-border spinner-border-sm me-2" />}
                  {saveStatus === 'saved' && <><i className="bi bi-check-circle me-1" />Saved</>}
                  {saveStatus === 'exists' && <><i className="bi bi-check-circle me-1" />Already Saved</>}
                  {saveStatus === 'idle' && <><i className="bi bi-heart me-1" />Save to Favorites</>}
                </button>
              </div>
              <div className="col-md-8">
                <h3>{show.name}</h3>
                {show.tagline && (
                  <p className="text-muted fst-italic">"{show.tagline}"</p>
                )}
                <div className="mb-3">
                  {show.vote_average != null && (
                    <span className="badge bg-primary me-2">
                      <i className="bi bi-star-fill me-1" />
                      {show.vote_average.toFixed(1)}
                      {show.vote_count != null && ` (${show.vote_count} votes)`}
                    </span>
                  )}
                  {show.first_air_date && (
                    <span className="badge bg-info me-2">
                      <i className="bi bi-calendar me-1" />
                      {show.first_air_date.slice(0, 4)}
                    </span>
                  )}
                  {show.number_of_seasons != null && (
                    <span className="badge bg-secondary me-2">
                      <i className="bi bi-collection-play me-1" />
                      {show.number_of_seasons} season{show.number_of_seasons !== 1 ? 's' : ''}
                    </span>
                  )}
                  {show.status && (
                    <span className="badge bg-secondary">
                      {show.status}
                    </span>
                  )}
                </div>
                {show.genres && show.genres.length > 0 && (
                  <p><strong>Genres:</strong> {show.genres.map((g) => g.name).join(', ')}</p>
                )}
                <h5 className="mt-3">Overview</h5>
                <p>{show.overview || 'No overview available.'}</p>
              </div>
            </div>

            <CastSection cast={show.credits?.cast ?? []} onCastClick={handleCastClick} />
            <WatchProviders providers={show['watch/providers']?.results ?? {}} />

            {show.recommendations && show.recommendations.results.length > 0 && (
              <div className="mt-4">
                <h6 className="fw-semibold mb-3">Recommended Shows</h6>
                <div className="d-flex gap-3 overflow-auto pb-2" style={{ scrollbarWidth: 'thin' }}>
                  {show.recommendations.results.slice(0, 10).map((rec) => (
                    <div
                      key={rec.id}
                      className="flex-shrink-0 text-center"
                      style={{ width: 100, cursor: 'pointer' }}
                      onClick={() => onNavigate && onNavigate(rec.id)}
                    >
                      <img
                        src={rec.poster_path ? `${TMDB_IMG}${rec.poster_path}` : '/img/no-image.png'}
                        alt={rec.name}
                        className="rounded mb-1"
                        style={{ width: 90, height: 130, objectFit: 'contain', backgroundColor: '#1a1a2e' }}
                        onError={(e) => { (e.target as HTMLImageElement).src = '/img/no-image.png'; }}
                      />
                      <div className="small text-truncate">{rec.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <ReviewSection reviews={reviews ?? []} />
          </>
        )}
      </Modal.Body>
    </Modal>
  );
}
