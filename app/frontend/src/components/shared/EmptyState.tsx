interface Props {
  message?: string;
  icon?: string;
}

export default function EmptyState({
  message = 'No results found.',
  icon = 'bi-inbox',
}: Props) {
  return (
    <div className="text-center py-5 text-muted">
      <i className={`bi ${icon}`} style={{ fontSize: '3rem' }} />
      <p className="mt-2">{message}</p>
    </div>
  );
}
