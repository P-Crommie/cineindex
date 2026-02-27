import ImageWithFallback from '@/components/shared/ImageWithFallback';
import type { Actor } from '@/types';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

interface Props {
  actor: Actor;
  onSaveFavorite?: (actor: Actor) => void;
  saveStatus?: 'idle' | 'loading' | 'saved' | 'exists' | 'error';
}

export default function ActorCard({ actor, onSaveFavorite, saveStatus = 'idle' }: Props) {
  const profileUrl = actor.profile_path
    ? `${TMDB_IMG}${actor.profile_path}`
    : undefined;

  return (
    <div className="col-xl-4">
      <div className="card">
        <div className="card-body profile-card pt-4 d-flex flex-column align-items-center">
          <ImageWithFallback
            src={profileUrl}
            alt={actor.name}
            height={300}
            className="rounded"
            style={{ objectFit: 'cover', width: '100%', maxHeight: 300 }}
          />
          <h2 className="mt-3">{actor.name}</h2>

          {onSaveFavorite && (
            <div className="mt-3">
              {saveStatus === 'saved' ? (
                <p className="text-success">Saved</p>
              ) : saveStatus === 'exists' ? (
                <p className="text-danger">Actor already in your favorite list</p>
              ) : saveStatus === 'error' ? (
                <>
                  <button
                    className="btn btn-outline-primary"
                    onClick={() => onSaveFavorite(actor)}
                  >
                    Save to favorite
                  </button>
                  <p className="text-danger mt-2">Failed to save. Please try again.</p>
                </>
              ) : (
                <button
                  className="btn btn-outline-primary"
                  onClick={() => onSaveFavorite(actor)}
                  disabled={saveStatus === 'loading'}
                >
                  {saveStatus === 'loading' ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true" />
                      Saving...
                    </>
                  ) : 'Save to favorite'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
