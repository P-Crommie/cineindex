import type { Movie } from '@/types';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w342';

interface Props {
  movies: Movie[];
  onSelect: (id: number) => void;
}

export default function RecommendationRow({ movies, onSelect }: Props) {
  if (!movies || movies.length === 0) return null;

  return (
    <div className="mt-4">
      <h6 className="fw-semibold mb-2">Recommendations</h6>
      <div className="d-flex gap-2 overflow-auto pb-2" style={{ scrollbarWidth: 'thin' }}>
        {movies.slice(0, 12).map((movie) => (
          <div
            key={movie.id}
            className="flex-shrink-0 cursor-pointer"
            style={{ width: 100 }}
            onClick={() => onSelect(movie.id)}
            role="button"
          >
            <img
              src={
                movie.poster_path
                  ? `${TMDB_IMG}${movie.poster_path}`
                  : '/img/no-image.png'
              }
              alt={movie.title}
              className="rounded w-100 mb-1"
              style={{ height: 150, objectFit: 'contain', backgroundColor: '#1a1a2e' }}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/img/no-image.png';
              }}
            />
            <div className="small text-truncate" title={movie.title}>
              {movie.title}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
