import { useNavigate } from 'react-router-dom';
import ImageWithFallback from '@/components/shared/ImageWithFallback';
import type { Actor } from '@/types';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

interface Props {
  actors: Actor[];
}

export default function ActorGrid({ actors }: Props) {
  const navigate = useNavigate();

  return (
    <div className="row">
      {actors.map((actor) => {
        const imageUrl = actor.profile_path
          ? `${TMDB_IMG}${actor.profile_path}`
          : undefined;

        const knownFor = actor.known_for
          ?.slice(0, 2)
          .map((m) => m.title ?? m.name)
          .filter(Boolean)
          .join(', ') ?? 'N/A';

        return (
          <div key={actor.id} className="col-xl-3 col-md-4 col-sm-6 mb-4">
            <div className="card h-100">
              <div className="card-body text-center">
                <ImageWithFallback
                  src={imageUrl}
                  alt={actor.name}
                  className="rounded"
                  style={{ width: '100%', maxHeight: 350, objectFit: 'cover' }}
                />
                <h5 className="card-title mt-3">{actor.name}</h5>
                <p className="card-text">
                  <small className="text-muted">
                    <strong>Known for:</strong>
                    <br />
                    {knownFor}
                  </small>
                </p>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate(`/actor/${actor.id}`)}
                >
                  <i className="bi bi-person me-1" />
                  View Details
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
