import React, { useEffect, useState } from 'react';
import { bookService, userService, loanService } from '../services/api';

export default function Dashboard() {
  const [stats, setStats] = useState({ books: 0, users: 0, loans: {}, overdue: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [books, users, loanSummary, overdue] = await Promise.all([
          bookService.getAll({ limit: 100 }),
          userService.getAll({ limit: 100 }),
          loanService.getSummary(),
          loanService.getOverdue(),
        ]);
        setStats({
          books: books.data.length,
          users: users.data.length,
          loans: loanSummary.data,
          overdue: overdue.data.total_overdue,
        });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  if (loading) return (
    <div className="loading"><div className="spinner" /> Chargement...</div>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Tableau de bord</div>
          <div className="page-subtitle">Vue d'ensemble de la bibliothèque</div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">Total Livres</div>
          <div className="stat-value">{stats.books}</div>
        </div>
        <div className="stat-card success">
          <div className="stat-label">Utilisateurs</div>
          <div className="stat-value">{stats.users}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Emprunts actifs</div>
          <div className="stat-value">{stats.loans.active || 0}</div>
        </div>
        <div className="stat-card warning">
          <div className="stat-label">Retournés</div>
          <div className="stat-value">{stats.loans.returned || 0}</div>
        </div>
        <div className="stat-card danger">
          <div className="stat-label">En retard</div>
          <div className="stat-value">{stats.overdue}</div>
        </div>
      </div>

      <div className="card">
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1 }}>
          Services en ligne
        </div>
        {[
          { name: 'book_service', port: '8001', label: 'Microservice Livres' },
          { name: 'user_service', port: '8002', label: 'Microservice Utilisateurs' },
          { name: 'loan_service', port: '8003', label: 'Microservice Emprunts' },
        ].map(s => (
          <div key={s.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
            <div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>{s.name}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: 12, marginLeft: 12 }}>{s.label}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-dim)' }}>:{s.port}</span>
              <span className="badge badge-success">● ONLINE</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
