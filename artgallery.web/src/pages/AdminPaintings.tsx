import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Navigate, NavLink } from 'react-router-dom';
import {
  createAdminPainting,
  deleteAdminPainting,
  getAdminCategories,
  getAdminPaintings,
  updateAdminPainting,
} from '../api/adminPaintingApi';
import { useAuth } from '../auth/AuthContext';
import { apiErrorMessage } from '../lib/problem';
import { formatPrice } from '../lib/format';
import type { AdminPainting, AdminPaintingInput, PaintingStatus } from '../types/api';

const emptyPainting: AdminPaintingInput = {
  title: '',
  description: '',
  price: 0,
  widthCm: 0,
  heightCm: 0,
  medium: '',
  year: new Date().getFullYear(),
  isFramed: false,
  status: 'Available',
  categoryId: null,
  imageUrl: '',
};

export function AdminPaintings() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AdminPaintingInput>(emptyPainting);
  const [error, setError] = useState<string | null>(null);

  const paintingsQuery = useQuery({
    queryKey: ['admin-paintings'],
    queryFn: getAdminPaintings,
    enabled: session?.roles.includes('Admin') === true,
  });
  const categoriesQuery = useQuery({
    queryKey: ['admin-categories'],
    queryFn: getAdminCategories,
    enabled: session?.roles.includes('Admin') === true,
  });

  const saveMutation = useMutation({
    mutationFn: async (input: AdminPaintingInput) =>
      editingId ? updateAdminPainting(editingId, input) : createAdminPainting(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-paintings'] });
      resetForm();
    },
  });
  const deleteMutation = useMutation({
    mutationFn: deleteAdminPainting,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['admin-paintings'] }),
  });

  if (!session) return <Navigate to="/login" replace />;
  if (!session.roles.includes('Admin')) return <Navigate to="/" replace />;

  function resetForm() {
    setEditingId(null);
    setForm(emptyPainting);
    setError(null);
  }

  function editPainting(painting: AdminPainting) {
    setEditingId(painting.id);
    setForm({
      title: painting.title,
      description: painting.description,
      price: painting.price,
      widthCm: painting.widthCm,
      heightCm: painting.heightCm,
      medium: painting.medium,
      year: painting.year,
      isFramed: painting.isFramed,
      status: painting.status,
      categoryId: painting.categoryId,
      imageUrl: painting.imageUrl,
    });
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      await saveMutation.mutateAsync({
        ...form,
        title: form.title.trim(),
        description: form.description?.trim() || null,
        medium: form.medium.trim(),
        imageUrl: form.imageUrl?.trim() || null,
      });
    } catch (caught) {
      setError(apiErrorMessage(caught, 'The painting could not be saved.'));
    }
  }

  return (
    <section className="admin-page">
      <header className="admin-heading">
        <h1>Painting inventory</h1>
        <span>{paintingsQuery.data?.length ?? 0} works</span>
      </header>
      <nav className="admin-section-nav" aria-label="Admin sections">
        <NavLink to="/admin/paintings">Paintings</NavLink>
        <NavLink to="/admin/settings">Settings</NavLink>
      </nav>

      <div className="admin-layout">
        <form className="admin-form" onSubmit={handleSubmit}>
          <header>
            <h2>{editingId ? 'Edit work' : 'Add work'}</h2>
            {editingId && <button type="button" className="text-button text-button--quiet" onClick={resetForm}>Cancel edit</button>}
          </header>
          <label><span>Title</span><input required maxLength={200} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></label>
          <label><span>Description</span><textarea maxLength={5000} value={form.description ?? ''} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
          <div className="admin-form__grid">
            <label><span>Price (VND)</span><input required type="number" min="0.01" step="0.01" value={form.price || ''} onChange={(event) => setForm({ ...form, price: Number(event.target.value) })} /></label>
            <label><span>Year</span><input type="number" min="1" max="3000" value={form.year ?? ''} onChange={(event) => setForm({ ...form, year: event.target.value ? Number(event.target.value) : null })} /></label>
            <label><span>Width (cm)</span><input required type="number" min="0.01" step="0.01" value={form.widthCm || ''} onChange={(event) => setForm({ ...form, widthCm: Number(event.target.value) })} /></label>
            <label><span>Height (cm)</span><input required type="number" min="0.01" step="0.01" value={form.heightCm || ''} onChange={(event) => setForm({ ...form, heightCm: Number(event.target.value) })} /></label>
          </div>
          <label><span>Medium</span><input required maxLength={120} value={form.medium} onChange={(event) => setForm({ ...form, medium: event.target.value })} /></label>
          <div className="admin-form__grid">
            <label><span>Category</span>
              <select value={form.categoryId ?? ''} onChange={(event) => setForm({ ...form, categoryId: event.target.value || null })}>
                <option value="">Uncategorized</option>
                {categoriesQuery.data?.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label><span>Status</span>
              <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as PaintingStatus })}>
                <option value="Available">Available</option>
                <option value="Reserved">Reserved</option>
                <option value="Sold">Sold</option>
                <option value="Hidden">Hidden</option>
              </select>
            </label>
          </div>
          <label><span>Image URL</span><input type="url" maxLength={2048} value={form.imageUrl ?? ''} onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} /></label>
          <label className="admin-form__check"><input type="checkbox" checked={form.isFramed} onChange={(event) => setForm({ ...form, isFramed: event.target.checked })} /><span>Framed</span></label>
          {error && <p className="admin-form__error" role="alert">{error}</p>}
          <button className="admin-form__submit" type="submit" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? 'Saving…' : editingId ? 'Save changes' : 'Add painting'}
          </button>
        </form>

        <div className="admin-list">
          {paintingsQuery.isPending ? (
            <p className="admin-state">Reading inventory…</p>
          ) : paintingsQuery.isError ? (
            <p className="admin-state">Could not read paintings.</p>
          ) : paintingsQuery.data?.length === 0 ? (
            <p className="admin-state">No paintings have been added.</p>
          ) : (
            <table>
              <thead><tr><th>Work</th><th>Category</th><th>Status</th><th>Price</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {paintingsQuery.data?.map((painting) => (
                  <tr key={painting.id}>
                    <td><strong>{painting.title}</strong><span>{painting.widthCm} × {painting.heightCm} cm · {painting.medium}</span></td>
                    <td>{painting.categoryName ?? '—'}</td>
                    <td><span className={`status status--${painting.status.toLowerCase()}`}>{painting.status}</span></td>
                    <td>{formatPrice(painting.price)}</td>
                    <td>
                      <div className="admin-list__actions">
                        <button type="button" onClick={() => editPainting(painting)}>Edit</button>
                        <button type="button" onClick={() => {
                          if (window.confirm(`Delete "${painting.title}"?`)) deleteMutation.mutate(painting.id);
                        }}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
