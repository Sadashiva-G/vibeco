import React from 'react';
import { AlertCircle, CheckCircle2, Radio, X } from 'lucide-react';

export function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="nn-toast-container" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`nn-toast is-${toast.type || 'info'}`}
          role={toast.type === 'error' ? 'alert' : 'status'}
        >
          <span className="nn-toast-icon">
            {toast.type === 'error' ? (
              <AlertCircle size={16} />
            ) : toast.type === 'sync' ? (
              <Radio size={16} />
            ) : (
              <CheckCircle2 size={16} />
            )}
          </span>
          <span className="nn-toast-message">{toast.message}</span>
          <button
            type="button"
            className="nn-toast-close"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
