import type { WatchProvidersResult } from '@/types';

const TMDB_IMG = 'https://image.tmdb.org/t/p/w92';

interface Props {
  providers: Record<string, WatchProvidersResult>;
}

export default function WatchProviders({ providers }: Props) {
  const us = providers['US'];
  if (!us) return null;

  const services = us.flatrate ?? us.rent ?? us.buy ?? [];
  if (services.length === 0) return null;

  return (
    <div className="mt-4">
      <h6 className="fw-semibold mb-2">
        Where to Watch{' '}
        {us.link && (
          <a
            href={us.link}
            target="_blank"
            rel="noopener noreferrer"
            className="small text-muted fw-normal ms-2"
          >
            <i className="bi bi-box-arrow-up-right" />
          </a>
        )}
      </h6>
      <div className="d-flex flex-wrap gap-2">
        {services.map((p) => (
          <img
            key={p.provider_id}
            src={`${TMDB_IMG}${p.logo_path}`}
            alt={p.provider_name}
            title={p.provider_name}
            className="rounded"
            style={{ width: 40, height: 40 }}
          />
        ))}
      </div>
    </div>
  );
}
