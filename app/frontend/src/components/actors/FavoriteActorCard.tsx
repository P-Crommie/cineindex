import { useState } from 'react';
import ImageWithFallback from '@/components/shared/ImageWithFallback';
import ImageGallery from './ImageGallery';
import type { FavoriteActor, MovieCredit } from '@/types';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

interface Props {
  actor: FavoriteActor;
  onEdit: (actorId: string, currentName: string) => void;
  onDelete: (actorId: string, actorName: string) => void;
}

export default function FavoriteActorCard({ actor, onEdit, onDelete }: Props) {
  const [showGallery, setShowGallery] = useState(false);

  const actorImageUrl = actor.actor_data.profile_path
    ? `${TMDB_IMG}${actor.actor_data.profile_path}`
    : undefined;

  return (
    <div id={`actor-detail-content-${actor._id}`} className="col-lg-12 mb-4">
      <div className="row">
        {/* Actor info panel */}
        <div className="col-xl-4 mb-3">
          <div className="card h-100">
            <div className="card-body">
              <ImageWithFallback
                src={actorImageUrl}
                alt={actor.actor_data.name}
                style={{ width: '100%', maxHeight: 600, objectFit: 'cover' }}
                className="rounded mb-3"
              />
              <h2 id={`actor-name-content-${actor._id}`}>{actor.actor_data.name}</h2>

              <div className="btn-group mt-2" role="group">
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => onEdit(actor._id, actor.actor_data.name)}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => onDelete(actor._id, actor.actor_data.name)}
                >
                  Delete
                </button>
              </div>

              <div className="mt-3">
                <button
                  className="btn btn-outline-info btn-sm"
                  onClick={() => setShowGallery((v) => !v)}
                >
                  <i className="bi bi-images me-1" />
                  {showGallery ? 'Hide Gallery' : 'View Gallery'}
                </button>
              </div>

              {showGallery && (
                <div className="mt-3">
                  <ImageGallery actorId={actor._id} />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Movie credits scroller */}
        <div className="col-xl-8">
          <h3>Movie Credits</h3>
          <div className="movie-scroller">
            {actor.movie_credits.map((movie: MovieCredit, idx: number) => (
              <MovieCreditCard key={movie.movie_id ?? idx} movie={movie} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MovieCreditCard({ movie }: { movie: MovieCredit }) {
  const imageUrl = movie.poster_path
    ? `${TMDB_IMG}${movie.poster_path}`
    : undefined;

  return (
    <div className="movie-credit-card card">
      <ImageWithFallback
        src={imageUrl}
        alt={movie.title}
        className="card-img-top"
        style={{ height: 260, objectFit: 'cover' }}
      />
      <div className="card-body p-2">
        <h6
          className="card-title"
          style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >
          {movie.title}
        </h6>
        <p className="card-text" style={{ fontSize: '0.75rem' }}>
          {movie.character && <span>As: {movie.character}<br /></span>}
          {movie.release_date && <span>{movie.release_date}</span>}
        </p>
        {movie.overview && (
          <p
            className="card-text"
            style={{ fontSize: '0.75rem', maxHeight: 60, overflow: 'hidden' }}
          >
            {movie.overview}
          </p>
        )}
      </div>
    </div>
  );
}


