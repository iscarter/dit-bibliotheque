import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { bookService } from '../services/api';

function BookModal({ book, onClose, onSave }) {
  const [form, setForm] = useState(book || { title: '', author: '', isbn: '', category: '', description: '', total_copies: 1, published_year: '' });
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.title || !form.author || !form.isbn) return toast.error('Titre, auteur et ISBN sont requis');
    setLoading(true);
    try {
      if (book) {
        await bookService.update(book.id, form);
        toast.success('Livre modifié');
      } else {
        await bookService.create(form);
        toast.success('Livre ajouté');
      }
      onSave();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">{book ? 'MODIFIER LIVRE' : 'AJOUTER LIVRE'}</div>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Titre *</label>
              <input className="form-input" value={form.title} onChange={e => set('title', e.target.value)} placeholder="Titre du livre" />
            </div>
            <div className="form-group">
              <label className="form-label">Auteur *</label>
              <input className="form-input" value={form.author} onChange={e => set('author', e.target.value)} placeholder="Auteur" />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">ISBN *</label>
              <input className="form-input" value={form.isbn} onChange={e => set('isbn', e.target.value)} placeholder="978-..." />
            </div>
            <div className="form-group">
              <label className="form-label">Catégorie</label>
              <input className="form-input" value={form.category} onChange={e => set('category', e.target.value)} placeholder="Informatique, IA..." />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Copies</label>
              <input className="form-input" type="number" min="1" value={form.total_copies} onChange={e => set('total_copies', parseInt(e.target.value))} />
            </div>
            <div className="form-group">
              <label className="form-label">Année</label>
              <input className="form-input" type="number" value={form.published_year} onChange={e => set('published_year', e.target.value)} placeholder="2024" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" value={form.description} onChange={e => set('description', e.target.value)} placeholder="Description..." />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={loading}>
            {loading ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function BooksPage() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editBook, setEditBook] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await bookService.getAll({ search: search || undefined });
      setBooks(res.data);
    } catch { toast.error('Erreur de chargement'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [search]);

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce livre ?')) return;
    try {
      await bookService.delete(id);
      toast.success('Livre supprimé');
      load();
    } catch (e) { toast.error(e.response?.data?.detail || 'Erreur'); }
  };

  return (
    <div>
      {showModal && <BookModal book={editBook} onClose={() => { setShowModal(false); setEditBook(null); }} onSave={() => { setShowModal(false); setEditBook(null); load(); }} />}

      <div className="page-header">
        <div>
          <div className="page-title">Livres</div>
          <div className="page-subtitle">{books.length} livre(s) dans le catalogue</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditBook(null); setShowModal(true); }}>+ Ajouter un livre</button>
      </div>

      <div className="table-container">
        <div className="table-toolbar">
          <input className="search-input" placeholder="Rechercher titre, auteur, ISBN..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        {loading ? (
          <div className="loading"><div className="spinner" /> Chargement...</div>
        ) : books.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">◻</div><div className="empty-text">Aucun livre trouvé</div></div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Titre</th>
                <th>Auteur</th>
                <th>ISBN</th>
                <th>Catégorie</th>
                <th>Disponible</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {books.map(b => (
                <tr key={b.id}>
                  <td className="monospace text-muted">{b.id}</td>
                  <td style={{ maxWidth: 200, fontWeight: 500 }}>{b.title}</td>
                  <td className="text-muted">{b.author}</td>
                  <td className="monospace text-small">{b.isbn}</td>
                  <td>{b.category ? <span className="badge badge-info">{b.category}</span> : '—'}</td>
                  <td>
                    <span className={`badge ${b.available_copies > 0 ? 'badge-success' : 'badge-danger'}`}>
                      {b.available_copies}/{b.total_copies}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-8">
                      <button className="btn btn-secondary btn-sm" onClick={() => { setEditBook(b); setShowModal(true); }}>Modifier</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(b.id)}>Supprimer</button>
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
