import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from 'react-bootstrap';
import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorAlert from '@/components/shared/ErrorAlert';
import { useMovieDetails, useMovieReviews, useAddFavoriteMovie } from '@/hooks/useMovies';
import CastSection from './CastSection';
import WatchProviders from './WatchProviders';
import RecommendationRow from './RecommendationRow';
import ReviewSection from './ReviewSection';
import toast from 'react-hot-toast';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const TMDB_ORIGINAL = 'https://image.tmdb.org/t/p/original';

interface Props {
  movieId: number | null;
  onClose: () => void;
  onNavigate?: (id: number) => void;
}

export default function MovieDetailModal({ movieId, onClose, onNavigate }: Props) {
  const navigate = useNavigate();
  const { data: movie, isLoading, error } = useMovieDetails(movieId);
  const { data: reviews } = useMovieReviews(movieId);
  const addFavorite = useAddFavoriteMovie();
  const [saveStatus, setSaveStatus] = useState<'idle' | 'loading' | 'saved' | 'exists'>('idle');

  const handleSave = async () => {
    if (!movie) return;
    setSaveStatus('loading');
    try {
      await addFavorite.mutateAsync(movie.id);
      setSaveStatus('saved');
      toast.success(`${movie.title} added to favorites!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('already exists')) {
        setSaveStatus('exists');
      } else {
        setSaveStatus('idle');
        toast.error('Failed to save movie.');
      }
    }
  };

  const handleRecommendationSelect = (id: number) => {
    if (onNavigate) {
      onNavigate(id);
    }
  };

  return (
    <Modal show={movieId !== null} onHide={onClose} size="lg" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title>{movie?.title ?? 'Movie Details'}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {isLoading && <LoadingSpinner text="Loading movie details..." size="sm" />}
        {error && <ErrorAlert message="Failed to load movie details. Please try again." />}
        {movie && (
          <>
            {movie.backdrop_path && (
              <img
                src={`${TMDB_ORIGINAL}${movie.backdrop_path}`}
                className="img-fluid rounded mb-3"
                alt={movie.title}
              />
            )}
            <div className="row">
              <div className="col-md-4">
                <img
                  src={movie.poster_path ? `${TMDB_IMG}${movie.poster_path}` : '/img/no-image.png'}
                  className="img-fluid rounded"
                  alt={movie.title}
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
                <h3>{movie.title}</h3>
                {movie.tagline && (
                  <p className="text-muted fst-italic">"{movie.tagline}"</p>
                )}
                <div className="mb-3">
                  <span className="badge bg-primary me-2">
                    <i className="bi bi-star-fill me-1" />
                    {movie.vote_average?.toFixed(1)} ({movie.vote_count} votes)
                  </span>
                  {movie.runtime && (
                    <span className="badge bg-secondary me-2">
                      <i className="bi bi-clock me-1" />
                      {movie.runtime} min
                    </span>
                  )}
                  {movie.release_date && (
                    <span className="badge bg-info">
                      <i className="bi bi-calendar me-1" />
                      {movie.release_date}
                    </span>
                  )}
                </div>
                {movie.genres && movie.genres.length > 0 && (
                  <p><strong>Genres:</strong> {movie.genres.map((g) => g.name).join(', ')}</p>
                )}
                {movie.budget != null && movie.budget > 0 && (
                  <p><strong>Budget:</strong> ${movie.budget.toLocaleString()}</p>
                )}
                {movie.revenue != null && movie.revenue > 0 && (
                  <p><strong>Revenue:</strong> ${movie.revenue.toLocaleString()}</p>
                )}
                <h5 className="mt-3">Overview</h5>
                <p>{movie.overview || 'No overview available.'}</p>
              </div>
            </div>

            <CastSection
              cast={movie.credits?.cast ?? []}
              onCastClick={(actorId) => { onClose(); navigate(`/actor/${actorId}`); }}
            />
            <WatchProviders providers={movie['watch/providers']?.results ?? {}} />
            <RecommendationRow
              movies={movie.recommendations?.results ?? []}
              onSelect={handleRecommendationSelect}
            />
            <ReviewSection reviews={reviews ?? []} />
          </>
        )}
      </Modal.Body>
    </Modal>
  );
}
