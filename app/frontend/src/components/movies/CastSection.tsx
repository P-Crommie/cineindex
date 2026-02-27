import type { CastMember } from '@/types';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w185';

interface Props {
  cast: CastMember[];
  onCastClick?: (actorId: number) => void;
}

export default function CastSection({ cast, onCastClick }: Props) {
  if (!cast || cast.length === 0) return null;

  const visible = cast.slice(0, 15);

  return (
    <div className="mt-4">
      <h6 className="fw-semibold mb-3">Cast</h6>
      <div className="d-flex gap-3 overflow-auto pb-2" style={{ scrollbarWidth: 'thin' }}>
        {visible.map((member) => (
          <div
            key={member.id}
            className="text-center flex-shrink-0"
            style={{ width: 80, cursor: onCastClick ? 'pointer' : 'default' }}
            onClick={() => onCastClick && onCastClick(member.id)}
            title={onCastClick ? `View ${member.name}'s profile` : undefined}
          >
            <img
              src={
                member.profile_path
                  ? `${TMDB_IMG}${member.profile_path}`
                  : '/img/no-image.png'
              }
              alt={member.name}
              className="rounded-circle object-fit-cover mb-1"
              style={{ width: 64, height: 64 }}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/img/no-image.png';
              }}
            />
            <div className="small fw-semibold text-truncate">{member.name}</div>
            <div className="small text-muted text-truncate">{member.character}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
