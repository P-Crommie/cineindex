import ImageWithFallback from '@/components/shared/ImageWithFallback';
import type { Movie } from '@/types';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

interface Props {
  movie: Movie;
  onViewDetails?: (movieId: number) => void;
}

export default function MovieCard({ movie, onViewDetails }: Props) {
  const imageUrl = movie.poster_path ? `${TMDB_IMG}${movie.poster_path}` : undefined;
  const releaseYear = movie.release_date
    ? new Date(movie.release_date).getFullYear()
    : 'N/A';
  const rating = movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A';
  const overview = movie.overview
    ? movie.overview.length > 150
      ? movie.overview.substring(0, 150) + '...'
      : movie.overview
    : 'No overview available.';

  return (
    <div className="col-xl-3 col-md-4 col-sm-6 mb-4">
      <div className="card h-100">
        <ImageWithFallback
          src={imageUrl}
          alt={movie.title}
          className="card-img-top"
          style={{ height: 400, objectFit: 'contain', backgroundColor: '#1a1a2e' }}
        />
        <div className="card-body d-flex flex-column">
          <h5 className="card-title">{movie.title}</h5>
          <p className="card-text">
            <small className="text-muted">
              <i className="bi bi-calendar me-1" />
              {releaseYear}&nbsp;&nbsp;
              <i className="bi bi-star-fill text-warning me-1" />
              {rating}
            </small>
          </p>
          <p className="card-text">
            <small>{overview}</small>
          </p>
          {onViewDetails && (
            <button
              className="btn btn-primary btn-sm mt-auto"
              onClick={() => onViewDetails(movie.id)}
            >
              <i className="bi bi-info-circle me-1" />
              View Details
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
