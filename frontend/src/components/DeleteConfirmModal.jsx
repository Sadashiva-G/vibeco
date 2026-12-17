import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export function DeleteConfirmModal({ note, isDeleting, onCancel, onConfirm }) {
  if (!note) return null;

  return (
    <div
      className="nn-modal-backdrop"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="nn-delete-title"
    >
      <div className="nn-confirm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="nn-confirm-header">
          <div className="nn-confirm-icon">
            <AlertTriangle size={20} />
          </div>
          <button
            type="button"
            className="nn-close-btn"
            onClick={onCancel}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <h3 id="nn-delete-title" className="nn-confirm-title">
          Delete &ldquo;{note.title}&rdquo;?
        </h3>
        <p className="nn-confirm-desc">
          This note will be permanently removed from your workspace and any
          other open NoteNest tabs.
        </p>

        <div className="nn-confirm-actions">
          <button
            type="button"
            className="nn-btn nn-btn-secondary"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Keep Note
          </button>
          <button
            type="button"
            className="nn-btn nn-btn-danger"
            onClick={() => onConfirm(note)}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Delete Note'}
          </button>
        </div>
      </div>
    </div>
  );
}
