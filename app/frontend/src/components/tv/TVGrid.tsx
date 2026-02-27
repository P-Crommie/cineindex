import type { TVShow } from '@/types';
import TVCard from './TVCard';

interface Props {
  shows: TVShow[];
  onViewDetails?: (id: number) => void;
}

export default function TVGrid({ shows, onViewDetails }: Props) {
  if (!shows || shows.length === 0) return null;

  return (
    <div className="row g-3">
      {shows.map((show) => (
        <TVCard key={show.id} show={show} onViewDetails={onViewDetails} />
      ))}
    </div>
  );
}
