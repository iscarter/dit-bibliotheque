import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import BooksPage from './pages/BooksPage';
import UsersPage from './pages/UsersPage';
import LoansPage from './pages/LoansPage';
import Dashboard from './pages/Dashboard';
import './App.css';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Tableau de bord', icon: '◈' },
  { id: 'books', label: 'Livres', icon: '◻' },
  { id: 'users', label: 'Utilisateurs', icon: '◯' },
  { id: 'loans', label: 'Emprunts', icon: '◆' },
];

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard': return <Dashboard />;
      case 'books': return <BooksPage />;
      case 'users': return <UsersPage />;
      case 'loans': return <LoansPage />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="app-layout">
      <Toaster position="top-right" toastOptions={{ style: { fontFamily: 'DM Sans', borderRadius: '2px' } }} />
      
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark">DIT</div>
          <div className="brand-sub">Bibliothèque<br/>Numérique</div>
        </div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => setActivePage(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="version-tag">v1.0.0 — DevOps M1</div>
        </div>
      </aside>

      {/* Main content */}
      <main className="main-content">
        <div className="page-wrapper">
          {renderPage()}
        </div>
      </main>
    </div>
  );
}
