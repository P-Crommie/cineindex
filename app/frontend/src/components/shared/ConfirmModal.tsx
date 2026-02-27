import { Modal, Button } from 'react-bootstrap';

interface Props {
  show: boolean;
  title: string;
  body: React.ReactNode;
  onConfirm: () => void;
  onClose: () => void;
  confirmLabel?: string;
  loading?: boolean;
}

export default function ConfirmModal({
  show,
  title,
  body,
  onConfirm,
  onClose,
  confirmLabel = 'Confirm',
  loading = false,
}: Props) {
  return (
    <Modal show={show} onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>{body}</Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Close
        </Button>
        <Button variant="primary" onClick={onConfirm} disabled={loading}>
          {loading ? (
            <>
              <span className="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true" />
              Loading...
            </>
          ) : confirmLabel}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
