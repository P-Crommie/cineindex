import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center" style={{ minHeight: '60vh' }}>
      <h1 style={{ fontSize: '5rem', fontWeight: 700, color: '#4154f1' }}>404</h1>
      <h2 className="mb-3">Page Not Found</h2>
      <p className="text-muted mb-4">The page you are looking for does not exist.</p>
      <Link to="/" className="btn btn-primary">
        <i className="bi bi-house me-2" />
        Go Home
      </Link>
    </div>
  );
}
