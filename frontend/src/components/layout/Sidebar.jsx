/**
 * Sidebar navigation component.
 */
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useTheme } from '../../contexts/ThemeContext.jsx';

const navItems = [
  { to: '/', icon: 'bi-speedometer2', label: 'Dashboard', exact: true },
  { to: '/projects', icon: 'bi-folder2-open', label: 'Projects' },
  { to: '/tasks', icon: 'bi-check2-square', label: 'Tasks' },
  { to: '/chatbot', icon: 'bi-chat-dots', label: 'AI Chatbot' },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className={`tf-sidebar ${open ? 'open' : ''}`}>
      {/* Brand */}
      <div className="brand">
        <div className="brand-icon">
          <i className="bi bi-check2-all" />
        </div>
        <span className="brand-name">TaskFlow</span>
        <button
          className="btn btn-sm ms-auto d-md-none"
          style={{ color: 'white' }}
          onClick={onClose}
        >
          <i className="bi bi-x-lg" />
        </button>
      </div>

      {/* User info */}
      <div className="px-4 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
        <div className="d-flex align-items-center gap-2">
          <div className="tf-avatar">{user?.username?.[0]?.toUpperCase()}</div>
          <div>
            <div style={{ color: 'white', fontSize: '0.875rem', fontWeight: 600 }}>
              {user?.full_name || user?.username}
            </div>
            <span className={`role-badge role-${user?.role}`}>{user?.role}</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-grow-1 py-2">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.exact}
            className={({ isActive }) => `tf-nav-item ${isActive ? 'active' : ''}`}
            onClick={onClose}
          >
            <i className={`bi ${item.icon}`} style={{ fontSize: '1.1rem' }} />
            {item.label}
          </NavLink>
        ))}
      </div>

      {/* Bottom controls */}
      <div className="p-3" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <button
          onClick={toggleTheme}
          className="tf-nav-item w-100 text-start border-0"
          style={{ background: 'transparent', cursor: 'pointer' }}
        >
          <i className={`bi ${theme === 'dark' ? 'bi-sun' : 'bi-moon'}`} />
          {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
        </button>
        <button
          onClick={handleLogout}
          className="tf-nav-item w-100 text-start border-0 mt-1"
          style={{ background: 'transparent', cursor: 'pointer', color: '#FCA5A5' }}
        >
          <i className="bi bi-box-arrow-right" />
          Logout
        </button>
      </div>
    </nav>
  );
}
