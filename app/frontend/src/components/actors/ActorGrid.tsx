import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import ImageWithFallback from '@/components/shared/ImageWithFallback';
import { useAddFavorite } from '@/hooks/useActors';
import type { Actor } from '@/types';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';

interface Props {
  actors: Actor[];
}

export default function ActorGrid({ actors }: Props) {
  const navigate = useNavigate();
  const addFavorite = useAddFavorite();
  const [savingId, setSavingId] = useState<number | null>(null);

  const handleSave = async (actor: Actor) => {
    setSavingId(actor.id);
    try {
      await addFavorite.mutateAsync({ actorId: actor.id, name: actor.name });
      toast.success(`${actor.name} saved to favorites!`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message.toLowerCase().includes('already')
          ? `${actor.name} is already in favorites.`
          : `Failed to save ${actor.name}.`;
      toast.error(msg);
    } finally {
      setSavingId(null);
    }
  };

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

        const isSaving = savingId === actor.id;

        return (
          <div key={actor.id} className="col-xl-3 col-md-4 col-sm-6 mb-4">
            <div className="card h-100">
              <div className="card-body text-center d-flex flex-column">
                <ImageWithFallback
                  src={imageUrl}
                  alt={actor.name}
                  className="rounded"
                  style={{ width: '100%', maxHeight: 350, objectFit: 'contain', backgroundColor: '#1a1a2e', borderRadius: 8 }}
                />
                <h5 className="card-title mt-3">{actor.name}</h5>
                <p className="card-text flex-grow-1">
                  <small className="text-muted">
                    <strong>Known for:</strong>
                    <br />
                    {knownFor}
                  </small>
                </p>
                <div className="d-flex gap-2 justify-content-center mt-2">
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => navigate(`/actor/${actor.id}`)}
                  >
                    <i className="bi bi-person me-1" />
                    View Details
                  </button>
                  <button
                    className="btn btn-outline-danger btn-sm"
                    onClick={() => handleSave(actor)}
                    disabled={isSaving}
                  >
                    {isSaving ? (
                      <span className="spinner-border spinner-border-sm" />
                    ) : (
                      <i className="bi bi-heart me-1" />
                    )}
                    {isSaving ? '' : 'Save'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
