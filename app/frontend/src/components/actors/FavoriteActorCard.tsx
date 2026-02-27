import { useState } from 'react';
import ImageWithFallback from '@/components/shared/ImageWithFallback';
import ImageGallery from './ImageGallery';
import type { FavoriteActor, MovieCredit } from '@/types';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

type CreditTab = 'movies' | 'tv';

interface Props {
  actor: FavoriteActor;
  onEdit: (actorId: string, currentName: string) => void;
  onDelete: (actorId: string, actorName: string) => void;
}

export default function FavoriteActorCard({ actor, onEdit, onDelete }: Props) {
  const [showGallery, setShowGallery] = useState(false);
  const [creditTab, setCreditTab] = useState<CreditTab>('movies');

  const actorImageUrl = actor.actor_data.profile_path
    ? `${TMDB_IMG}${actor.actor_data.profile_path}`
    : undefined;

  const movieCredits = actor.movie_credits.filter(
    (c) => !c.media_type || c.media_type === 'movie',
  );
  const tvCredits = actor.movie_credits.filter((c) => c.media_type === 'tv');

  const visibleCredits = creditTab === 'movies' ? movieCredits : tvCredits;

  return (
    <div id={`actor-detail-content-${actor._id}`} className="col-lg-12 mb-4">
      <div className="row">
        {/* Actor info panel */}
        <div className="col-xl-3 mb-3">
          <div className="card h-100">
            <div className="card-body d-flex flex-column align-items-center text-center">
              <ImageWithFallback
                src={actorImageUrl}
                alt={actor.actor_data.name}
                style={{ width: '100%', maxHeight: 320, objectFit: 'contain', backgroundColor: '#1a1a2e', borderRadius: 8 }}
                className="mb-3"
              />
              <h5 className="mb-2">{actor.actor_data.name}</h5>

              <div className="btn-group mt-1" role="group">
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
                <div className="mt-3 w-100">
                  <ImageGallery actorId={actor._id} />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Credits scroller */}
        <div className="col-xl-9">
          <div className="d-flex align-items-center justify-content-between mb-2">
            <h5 className="mb-0">Credits</h5>
            <ul className="nav nav-pills nav-pills-sm" style={{ fontSize: '0.82rem' }}>
              <li className="nav-item">
                <button
                  className={`nav-link py-1 px-2 ${creditTab === 'movies' ? 'active' : ''}`}
                  onClick={() => setCreditTab('movies')}
                >
                  <i className="bi bi-film me-1" />
                  Movies
                  {movieCredits.length > 0 && (
                    <span className="badge bg-secondary ms-1">{movieCredits.length}</span>
                  )}
                </button>
              </li>
              <li className="nav-item">
                <button
                  className={`nav-link py-1 px-2 ${creditTab === 'tv' ? 'active' : ''}`}
                  onClick={() => setCreditTab('tv')}
                >
                  <i className="bi bi-tv me-1" />
                  TV Shows
                  {tvCredits.length > 0 && (
                    <span className="badge bg-secondary ms-1">{tvCredits.length}</span>
                  )}
                </button>
              </li>
            </ul>
          </div>

          {visibleCredits.length === 0 ? (
            <p className="text-muted">
              No {creditTab === 'movies' ? 'movie' : 'TV'} credits found.
            </p>
          ) : (
            <div className="movie-scroller">
              {visibleCredits.map((credit: MovieCredit, idx: number) => (
                <CreditCard key={credit.movie_id ?? idx} credit={credit} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CreditCard({ credit }: { credit: MovieCredit }) {
  const imageUrl = credit.poster_path ? `${TMDB_IMG}${credit.poster_path}` : undefined;

  return (
    <div className="movie-credit-card card" style={{ minWidth: 160, maxWidth: 160 }}>
      <ImageWithFallback
        src={imageUrl}
        alt={credit.title}
        className="card-img-top"
        style={{ width: '100%', height: 220, objectFit: 'contain', backgroundColor: '#1a1a2e' }}
      />
      <div className="card-body p-2">
        <h6
          className="card-title mb-1"
          style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: '0.78rem' }}
        >
          {credit.title}
        </h6>
        <p className="card-text mb-0" style={{ fontSize: '0.72rem', color: '#888' }}>
          {credit.character && <span>as {credit.character}<br /></span>}
          {credit.release_date && <span>{credit.release_date.slice(0, 4)}</span>}
          {credit.episode_count != null && (
            <span className="ms-1">· {credit.episode_count} ep</span>
          )}
        </p>
      </div>
    </div>
  );
}
