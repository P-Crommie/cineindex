import LoadingSpinner from '@/components/shared/LoadingSpinner';
import ErrorAlert from '@/components/shared/ErrorAlert';
import { useActorImages } from '@/hooks/useActors';

interface Props {
  actorId: string;
}

export default function ImageGallery({ actorId }: Props) {
  const { data: images, isLoading, error } = useActorImages(actorId);

  if (isLoading) return <LoadingSpinner text="Loading images..." />;
  if (error) return <ErrorAlert message="Failed to load images. Please try again." />;
  if (!images || images.length === 0)
    return <div className="alert alert-info">No images available.</div>;

  return (
    <div className="row">
      {images.slice(0, 12).map((image) => (
        <div key={image.file_path} className="col-md-3 col-sm-4 mb-3">
          <img
            src={image.url}
            className="img-fluid rounded"
            alt="Actor"
            style={{ cursor: 'pointer', width: '100%', objectFit: 'cover' }}
            onClick={() => window.open(image.original_url, '_blank')}
          />
        </div>
      ))}
    </div>
  );
}
