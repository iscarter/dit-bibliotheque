import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { loanService, bookService, userService } from '../services/api';

function LoanModal({ onClose, onSave }) {
  const [form, setForm] = useState({ user_id: '', book_id: '', duration_days: 14, notes: '' });
  const [users, setUsers] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([userService.getAll({ limit: 100 }), bookService.getAll({ limit: 100 })])
      .then(([u, b]) => { setUsers(u.data.filter(x => x.is_active)); setBooks(b.data.filter(x => x.available_copies > 0)); })
      .catch(() => toast.error('Erreur chargement'));
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.user_id || !form.book_id) return toast.error('Utilisateur et livre requis');
    setLoading(true);
    try {
      await loanService.create({ ...form, user_id: parseInt(form.user_id), book_id: parseInt(form.book_id) });
      toast.success('Emprunt créé avec succès');
      onSave();
    } catch (e) { toast.error(e.response?.data?.detail || 'Erreur'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">NOUVEL EMPRUNT</div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="form-group">
            <label className="form-label">Utilisateur *</label>
            <select className="form-select" value={form.user_id} onChange={e => set('user_id', e.target.value)}>
              <option value="">Sélectionner un utilisateur</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.first_name} {u.last_name} — {u.email}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Livre *</label>
            <select className="form-select" value={form.book_id} onChange={e => set('book_id', e.target.value)}>
              <option value="">Sélectionner un livre disponible</option>
              {books.map(b => <option key={b.id} value={b.id}>{b.title} — {b.author} ({b.available_copies} dispo.)</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Durée (jours)</label>
            <input className="form-input" type="number" min="1" max="60" value={form.duration_days} onChange={e => set('duration_days', parseInt(e.target.value))} />
          </div>
          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea className="form-textarea" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Remarques optionnelles..." />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>{loading ? '...' : 'Créer emprunt'}</button>
        </div>
      </div>
    </div>
  );
}

const STATUS_LABELS = { ACTIF: 'Actif', RETOURNE: 'Retourné', EN_RETARD: 'En retard' };
const STATUS_COLORS = { ACTIF: 'badge-info', RETOURNE: 'badge-success', EN_RETARD: 'badge-danger' };

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function LoansPage() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [showModal, setShowModal] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await loanService.getAll({ status: filter || undefined });
      setLoans(res.data);
    } catch { toast.error('Erreur'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filter]);

  const handleReturn = async (id) => {
    if (!window.confirm('Confirmer le retour de ce livre ?')) return;
    try { await loanService.returnBook(id); toast.success('Livre retourné !'); load(); }
    catch (e) { toast.error(e.response?.data?.detail || 'Erreur'); }
  };

  return (
    <div>
      {showModal && <LoanModal onClose={() => setShowModal(false)} onSave={() => { setShowModal(false); load(); }} />}
      <div className="page-header">
        <div>
          <div className="page-title">Emprunts</div>
          <div className="page-subtitle">{loans.length} emprunt(s) trouvé(s)</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>+ Nouvel emprunt</button>
      </div>
      <div className="table-container">
        <div className="table-toolbar">
          <select className="form-select" style={{ width: 'auto' }} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">Tous les statuts</option>
            <option value="ACTIF">Actifs</option>
            <option value="RETOURNE">Retournés</option>
            <option value="EN_RETARD">En retard</option>
          </select>
        </div>
        {loading ? <div className="loading"><div className="spinner" /> Chargement...</div>
          : loans.length === 0 ? <div className="empty-state"><div className="empty-icon">◆</div><div className="empty-text">Aucun emprunt</div></div>
          : (
          <table>
            <thead><tr><th>#</th><th>Utilisateur</th><th>Livre</th><th>Emprunté le</th><th>Échéance</th><th>Retour</th><th>Statut</th><th>Actions</th></tr></thead>
            <tbody>
              {loans.map(l => (
                <tr key={l.id}>
                  <td className="monospace text-muted">{l.id}</td>
                  <td className="monospace text-small">user#{l.user_id}</td>
                  <td className="monospace text-small">book#{l.book_id}</td>
                  <td className="text-small text-muted">{formatDate(l.loan_date)}</td>
                  <td className="text-small" style={{ color: l.is_overdue ? 'var(--danger)' : 'inherit' }}>{formatDate(l.due_date)}</td>
                  <td className="text-small text-muted">{formatDate(l.return_date)}</td>
                  <td>
                    <span className={`badge ${l.is_overdue ? 'badge-danger' : STATUS_COLORS[l.status]}`}>
                      {l.is_overdue ? '⚠ EN RETARD' : STATUS_LABELS[l.status]}
                    </span>
                  </td>
                  <td>
                    {l.status !== 'RETOURNE' && (
                      <button className="btn btn-success btn-sm" onClick={() => handleReturn(l.id)}>Retourner</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
