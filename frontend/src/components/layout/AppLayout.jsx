/**
 * Main application layout with sidebar and navbar.
 */
import React, { useState } from 'react';
import Sidebar from './Sidebar.jsx';
import Navbar from './Navbar.jsx';

export default function AppLayout({ children, title }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="d-flex">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="tf-main flex-grow-1">
        <Navbar title={title} onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
        <div className="tf-content">{children}</div>
      </div>
    </div>
  );
}
