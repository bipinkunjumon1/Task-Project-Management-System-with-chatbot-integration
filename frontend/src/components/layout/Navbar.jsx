/**
 * Top navigation bar.
 */
import React from 'react';
import { useTheme } from '../../contexts/ThemeContext.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';

export default function Navbar({ title, onMenuToggle }) {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  return (
    <div className="tf-topbar">
      <div className="d-flex align-items-center gap-3">
        <button
          className="btn btn-sm d-md-none"
          onClick={onMenuToggle}
          style={{ border: '1px solid var(--tf-border)' }}
        >
          <i className="bi bi-list" />
        </button>
        <h5 className="mb-0 fw-bold">{title}</h5>
      </div>

      <div className="d-flex align-items-center gap-2">
        <button
          onClick={toggleTheme}
          className="btn btn-sm"
          style={{ border: '1px solid var(--tf-border)', borderRadius: 8 }}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          <i className={`bi ${theme === 'dark' ? 'bi-sun' : 'bi-moon-stars'}`} />
        </button>
        <div className="tf-avatar" title={user?.username}>
          {user?.username?.[0]?.toUpperCase()}
        </div>
      </div>
    </div>
  );
}
