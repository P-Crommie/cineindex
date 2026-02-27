import { useState } from 'react';
import type { MovieReview } from '@/types';

interface Props {
  reviews: MovieReview[];
}

function ReviewCard({ review }: { review: MovieReview }) {
  const [expanded, setExpanded] = useState(false);
  const limit = 300;
  const isLong = review.content.length > limit;
  const displayed = expanded || !isLong ? review.content : review.content.slice(0, limit) + '…';

  return (
    <div className="card mb-2 border-0 bg-light">
      <div className="card-body py-2 px-3">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <span className="fw-semibold small">{review.author}</span>
          <a
            href={review.url}
            target="_blank"
            rel="noopener noreferrer"
            className="small text-muted"
          >
            <i className="bi bi-box-arrow-up-right" />
          </a>
        </div>
        <p className="small mb-1" style={{ whiteSpace: 'pre-line' }}>
          {displayed}
        </p>
        {isLong && (
          <button
            className="btn btn-link btn-sm p-0 small"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>
    </div>
  );
}

export default function ReviewSection({ reviews }: Props) {
  if (!reviews || reviews.length === 0) return null;

  return (
    <div className="mt-4">
      <h6 className="fw-semibold mb-2">Reviews</h6>
      {reviews.slice(0, 3).map((r) => (
        <ReviewCard key={r.id} review={r} />
      ))}
    </div>
  );
}
