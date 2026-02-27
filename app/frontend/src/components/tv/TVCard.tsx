import type { TVShow } from '@/types';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w342';

interface Props {
  show: TVShow;
  onViewDetails?: (id: number) => void;
}

export default function TVCard({ show, onViewDetails }: Props) {
  const posterUrl = show.poster_path ? `${TMDB_IMG}${show.poster_path}` : '/img/no-image.png';
  const year = show.first_air_date ? show.first_air_date.slice(0, 4) : '';
  const rating = show.vote_average ? show.vote_average.toFixed(1) : null;

  return (
    <div className="col-xl-3 col-md-4 col-sm-6">
      <div className="card h-100 border-0 shadow-sm">
        <img
          src={posterUrl}
          alt={show.name}
          className="card-img-top"
          style={{ height: 280, objectFit: 'contain', backgroundColor: '#1a1a2e' }}
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/img/no-image.png';
          }}
        />
        <div className="card-body d-flex flex-column">
          <h6 className="card-title fw-semibold mb-1 text-truncate" title={show.name}>
            {show.name}
          </h6>
          <div className="d-flex align-items-center gap-2 mb-2">
            {year && <span className="small text-muted">{year}</span>}
            {rating && (
              <span className="badge bg-warning text-dark">
                <i className="bi bi-star-fill me-1" />
                {rating}
              </span>
            )}
          </div>
          {show.overview && (
            <p className="card-text small text-muted flex-grow-1" style={{ overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
              {show.overview}
            </p>
          )}
          {onViewDetails && (
            <button
              className="btn btn-outline-primary btn-sm mt-2"
              onClick={() => onViewDetails(show.id)}
            >
              View Details
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
