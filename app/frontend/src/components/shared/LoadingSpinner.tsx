interface Props {
  text?: string;
  size?: 'sm' | 'md';
}

export default function LoadingSpinner({ text = 'Loading...', size = 'md' }: Props) {
  const spinnerClass = size === 'sm' ? 'spinner-border spinner-border-sm' : 'spinner-grow spinner-grow-sm';
  return (
    <div className="text-center py-4">
      <button className="btn btn" type="button" disabled>
        <span className={spinnerClass} role="status" aria-hidden="true" />
        {' '}{text}
      </button>
    </div>
  );
}
