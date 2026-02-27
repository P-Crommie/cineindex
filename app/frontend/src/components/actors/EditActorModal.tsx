import { useState } from 'react';
import { Modal, Button } from 'react-bootstrap';

interface EditActorModalProps {
  show: boolean;
  actorName: string;
  onClose: () => void;
  onSave: (name: string) => void;
  loading: boolean;
}

export default function EditActorModal({
  show,
  actorName,
  onClose,
  onSave,
  loading,
}: EditActorModalProps) {
  const [name, setName] = useState(actorName);

  // Sync when prop changes
  useState(() => {
    setName(actorName);
  });

  return (
    <Modal show={show} onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>Update Actor</Modal.Title>
      </Modal.Header>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onSave(name.trim());
        }}
      >
        <Modal.Body>
          <div className="row mb-3">
            <label className="col-sm-2 col-form-label">Name</label>
            <div className="col-sm-10">
              <input
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Close
          </Button>
          <Button type="submit" variant="primary" disabled={loading || !name.trim()}>
            {loading ? (
              <>
                <span
                  className="spinner-border spinner-border-sm me-1"
                  role="status"
                  aria-hidden="true"
                />
                Saving...
              </>
            ) : (
              'Save changes'
            )}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
