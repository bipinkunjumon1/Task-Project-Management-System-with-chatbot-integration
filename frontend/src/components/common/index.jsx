/**
 * Reusable common components: Spinner, Modal, Badges.
 */
import React from 'react';

// ── Spinner ──────────────────────────────────────────────
export function Spinner({ size = 'md', text = 'Loading...' }) {
  const sizes = { sm: '1rem', md: '2rem', lg: '3rem' };
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 gap-2">
      <div
        className="spinner-border"
        style={{ width: sizes[size], height: sizes[size], color: 'var(--tf-primary)' }}
        role="status"
      />
      <small className="text-muted">{text}</small>
    </div>
  );
}

// ── Modal ────────────────────────────────────────────────
export function Modal({ show, onClose, title, children, size = 'md' }) {
  if (!show) return null;
  const maxWidths = { sm: 400, md: 560, lg: 720 };
  return (
    <div className="tf-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="tf-modal" style={{ maxWidth: maxWidths[size] }}>
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h5 className="mb-0 fw-bold">{title}</h5>
          <button className="btn btn-sm btn-outline-secondary" onClick={onClose}>
            <i className="bi bi-x-lg" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── Status Badge ─────────────────────────────────────────
export function StatusBadge({ status }) {
  const label = status?.replace('_', ' ');
  return (
    <span className={`badge badge-${status} px-2 py-1`} style={{ borderRadius: 6 }}>
      {label}
    </span>
  );
}

// ── Priority Badge ───────────────────────────────────────
export function PriorityBadge({ priority }) {
  const icons = { low: '↓', medium: '→', high: '↑', urgent: '⚠' };
  return (
    <span className={`badge badge-${priority} px-2 py-1`} style={{ borderRadius: 6 }}>
      {icons[priority]} {priority}
    </span>
  );
}

// ── Empty State ──────────────────────────────────────────
export function EmptyState({ icon = 'bi-inbox', title, message, action }) {
  return (
    <div className="text-center py-5">
      <i className={`bi ${icon}`} style={{ fontSize: '3rem', color: 'var(--tf-text-muted)' }} />
      <h5 className="mt-3 fw-semibold">{title}</h5>
      {message && <p className="text-muted">{message}</p>}
      {action}
    </div>
  );
}

// ── Alert ────────────────────────────────────────────────
export function Alert({ type = 'danger', message, onClose }) {
  if (!message) return null;
  return (
    <div className={`alert alert-${type} alert-dismissible`} role="alert">
      {message}
      {onClose && (
        <button type="button" className="btn-close" onClick={onClose} />
      )}
    </div>
  );
}

// ── Confirm Dialog ───────────────────────────────────────
export function ConfirmModal({ show, title, message, onConfirm, onCancel, loading }) {
  if (!show) return null;
  return (
    <div className="tf-modal-overlay">
      <div className="tf-modal" style={{ maxWidth: 400 }}>
        <h5 className="fw-bold mb-2">{title}</h5>
        <p className="text-muted">{message}</p>
        <div className="d-flex gap-2 justify-content-end mt-3">
          <button className="btn btn-outline-secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? <span className="spinner-border spinner-border-sm me-1" /> : null}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Route Guards ─────────────────────────────────────────
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner text="Authenticating..." />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export function RoleRoute({ children, roles }) {
  const { user } = useAuth();
  if (!roles.includes(user?.role)) {
    return (
      <div className="tf-content">
        <div className="alert alert-warning">
          <i className="bi bi-shield-exclamation me-2" />
          You don't have permission to access this page.
        </div>
      </div>
    );
  }
  return children;
}

export function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (user) return <Navigate to="/" replace />;
  return children;
}
