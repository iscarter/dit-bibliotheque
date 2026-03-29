import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { userService } from '../services/api';

const USER_TYPES = ['ETUDIANT', 'PROFESSEUR', 'PERSONNEL_ADMINISTRATIF'];
const TYPE_LABELS = { ETUDIANT: 'Étudiant', PROFESSEUR: 'Professeur', PERSONNEL_ADMINISTRATIF: 'Personnel Admin' };
const TYPE_COLORS = { ETUDIANT: 'badge-info', PROFESSEUR: 'badge-success', PERSONNEL_ADMINISTRATIF: 'badge-warning' };

function UserModal({ user, onClose, onSave }) {
  const [form, setForm] = useState(user || { first_name: '', last_name: '', email: '', phone: '', user_type: 'ETUDIANT', student_id: '', department: '' });
  const [loading, setLoading] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.first_name || !form.last_name || !form.email) return toast.error('Prénom, nom et email sont requis');
    setLoading(true);
    try {
      if (user) { await userService.update(user.id, form); toast.success('Utilisateur modifié'); }
      else { await userService.create(form); toast.success('Utilisateur créé'); }
      onSave();
    } catch (e) { toast.error(e.response?.data?.detail || 'Erreur'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{user ? 'MODIFIER UTILISATEUR' : 'CRÉER UTILISATEUR'}</div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Prénom *</label>
              <input className="form-input" value={form.first_name} onChange={e => set('first_name', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Nom *</label>
              <input className="form-input" value={form.last_name} onChange={e => set('last_name', e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input className="form-input" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Téléphone</label>
              <input className="form-input" value={form.phone} onChange={e => set('phone', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Type *</label>
              <select className="form-select" value={form.user_type} onChange={e => set('user_type', e.target.value)}>
                {USER_TYPES.map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">N° Étudiant</label>
              <input className="form-input" value={form.student_id} onChange={e => set('student_id', e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Département</label>
              <input className="form-input" value={form.department} onChange={e => set('department', e.target.value)} />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>{loading ? '...' : 'Enregistrer'}</button>
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await userService.getAll({ user_type: filter || undefined, search: search || undefined });
      setUsers(res.data);
    } catch { toast.error('Erreur'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [filter, search]);

  const handleDelete = async (id) => {
    if (!window.confirm('Désactiver cet utilisateur ?')) return;
    try { await userService.delete(id); toast.success('Utilisateur désactivé'); load(); }
    catch (e) { toast.error(e.response?.data?.detail || 'Erreur'); }
  };

  return (
    <div>
      {showModal && <UserModal user={editUser} onClose={() => { setShowModal(false); setEditUser(null); }} onSave={() => { setShowModal(false); setEditUser(null); load(); }} />}
      <div className="page-header">
        <div>
          <div className="page-title">Utilisateurs</div>
          <div className="page-subtitle">{users.length} utilisateur(s) enregistré(s)</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditUser(null); setShowModal(true); }}>+ Créer un utilisateur</button>
      </div>
      <div className="table-container">
        <div className="table-toolbar">
          <div className="flex gap-8">
            <input className="search-input" placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)} />
            <select className="form-select" style={{ width: 'auto' }} value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="">Tous les types</option>
              {USER_TYPES.map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
            </select>
          </div>
        </div>
        {loading ? <div className="loading"><div className="spinner" /> Chargement...</div>
          : users.length === 0 ? <div className="empty-state"><div className="empty-icon">◯</div><div className="empty-text">Aucun utilisateur</div></div>
          : (
          <table>
            <thead><tr><th>#</th><th>Nom</th><th>Email</th><th>Type</th><th>Département</th><th>Statut</th><th>Actions</th></tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td className="monospace text-muted">{u.id}</td>
                  <td style={{ fontWeight: 500 }}>{u.first_name} {u.last_name}</td>
                  <td className="text-muted text-small">{u.email}</td>
                  <td><span className={`badge ${TYPE_COLORS[u.user_type]}`}>{TYPE_LABELS[u.user_type]}</span></td>
                  <td className="text-muted">{u.department || '—'}</td>
                  <td><span className={`badge ${u.is_active ? 'badge-success' : 'badge-danger'}`}>{u.is_active ? 'Actif' : 'Inactif'}</span></td>
                  <td>
                    <div className="flex gap-8">
                      <button className="btn btn-secondary btn-sm" onClick={() => { setEditUser(u); setShowModal(true); }}>Modifier</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(u.id)}>Désactiver</button>
                    </div>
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
