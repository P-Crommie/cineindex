import type { Genre } from '@/types';

interface Props {
  genres: Genre[];
  selected: number | null;
  onSelect: (id: number | null) => void;
}

export default function GenreFilter({ genres, selected, onSelect }: Props) {
  if (!genres || genres.length === 0) return null;

  return (
    <div className="d-flex flex-wrap gap-2 mb-3">
      <span
        className={`badge rounded-pill px-3 py-2 fs-6 ${selected === null ? 'bg-primary' : 'bg-secondary text-dark bg-opacity-25'}`}
        style={{ cursor: 'pointer' }}
        onClick={() => onSelect(null)}
        role="button"
      >
        All
      </span>
      {genres.map((g) => (
        <span
          key={g.id}
          className={`badge rounded-pill px-3 py-2 fs-6 ${selected === g.id ? 'bg-primary' : 'bg-secondary text-dark bg-opacity-25'}`}
          style={{ cursor: 'pointer' }}
          onClick={() => onSelect(g.id)}
          role="button"
        >
          {g.name}
        </span>
      ))}
    </div>
  );
}
