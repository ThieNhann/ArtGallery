import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, NavLink } from 'react-router-dom';
import {
  createAdminPainting,
  deleteAdminPainting,
  deleteAdminPaintingImage,
  getAdminCategories,
  getAdminPaintings,
  reorderAdminPaintingImages,
  uploadAdminPaintingImages,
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
};

const maxImages = 8;
const maxImageSize = 10 * 1024 * 1024;

export function AdminPaintings() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AdminPaintingInput>(emptyPainting);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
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
    mutationFn: async ({ input, files }: { input: AdminPaintingInput; files: File[] }) => {
      const painting = editingId
        ? await updateAdminPainting(editingId, input)
        : await createAdminPainting(input);
      setEditingId(painting.id);
      if (files.length > 0) await uploadAdminPaintingImages(painting.id, files);
      return painting;
    },
    onSuccess: () => {
      resetForm();
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['admin-paintings'] }),
  });
  const deleteMutation = useMutation({
    mutationFn: deleteAdminPainting,
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['admin-paintings'] }),
    onError: (caught) => setError(apiErrorMessage(caught, 'The painting could not be deleted.')),
  });
  const deleteImageMutation = useMutation({
    mutationFn: ({ paintingId, imageId }: { paintingId: string; imageId: string }) =>
      deleteAdminPaintingImage(paintingId, imageId),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['admin-paintings'] }),
    onError: (caught) => setError(apiErrorMessage(caught, 'The image could not be deleted.')),
  });
  const reorderImagesMutation = useMutation({
    mutationFn: ({ paintingId, imageIds }: { paintingId: string; imageIds: string[] }) =>
      reorderAdminPaintingImages(paintingId, imageIds),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['admin-paintings'] }),
    onError: (caught) => setError(apiErrorMessage(caught, 'The image order could not be saved.')),
  });
  const editingPainting = paintingsQuery.data?.find((painting) => painting.id === editingId);

  useEffect(() => {
    const urls = selectedFiles.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [selectedFiles]);

  if (!session) return <Navigate to="/login" replace />;
  if (!session.roles.includes('Admin')) return <Navigate to="/" replace />;

  function resetForm() {
    setEditingId(null);
    setForm(emptyPainting);
    setSelectedFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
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
    });
    setSelectedFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      await saveMutation.mutateAsync({
        input: {
          ...form,
          title: form.title.trim(),
          description: form.description?.trim() || null,
          medium: form.medium.trim(),
        },
        files: selectedFiles,
      });
    } catch (caught) {
      setError(apiErrorMessage(caught, 'The painting could not be saved.'));
    }
  }

  function handleImageSelection(files: FileList | null) {
    if (!files) return;
    const nextFiles = Array.from(files);
    if (nextFiles.some((file) => file.size > maxImageSize)) {
      setError('Each image must be smaller than 10 MB.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (nextFiles.length + (editingPainting?.images.length ?? 0) > maxImages) {
      setError(`A painting can have up to ${maxImages} images.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setSelectedFiles(nextFiles);
    setError(null);
  }

  function moveImage(imageIds: string[], index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= imageIds.length || !editingId) return;
    const nextOrder = [...imageIds];
    [nextOrder[index], nextOrder[target]] = [nextOrder[target], nextOrder[index]];
    reorderImagesMutation.mutate({ paintingId: editingId, imageIds: nextOrder });
    setError(null);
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
          <label className="admin-image-upload">
            <span>Painting photos</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(event) => handleImageSelection(event.target.files)}
            />
            <small>JPEG, PNG, or WebP · up to 10 MB each · maximum 8 photos</small>
          </label>
          {selectedFiles.length > 0 && (
            <div className="admin-image-previews" aria-label="Selected photo previews">
              {selectedFiles.map((file, index) => (
                <figure key={`${file.name}-${file.lastModified}`}>
                  <img src={previews[index]} alt={`Selected photo ${index + 1}`} />
                  <figcaption>{file.name}</figcaption>
                </figure>
              ))}
            </div>
          )}
          {editingId && (editingPainting?.images.length ?? 0) > 0 && (
            <section className="admin-image-list" aria-label="Uploaded painting photos">
              <h3>Uploaded photos</h3>
              {editingPainting?.images.map((image, index, images) => (
                <div className="admin-image-list__item" key={image.id}>
                  <img src={image.thumbUrl} alt={`${form.title} photo ${index + 1}`} />
                  <span>{index === 0 ? 'Cover photo' : `Photo ${index + 1}`}</span>
                  <div>
                    <button
                      type="button"
                      aria-label={`Move photo ${index + 1} up`}
                      disabled={index === 0 || reorderImagesMutation.isPending}
                      onClick={() => moveImage(images.map((entry) => entry.id), index, -1)}
                    >Up</button>
                    <button
                      type="button"
                      aria-label={`Move photo ${index + 1} down`}
                      disabled={index === images.length - 1 || reorderImagesMutation.isPending}
                      onClick={() => moveImage(images.map((entry) => entry.id), index, 1)}
                    >Down</button>
                    <button
                      type="button"
                      aria-label={`Delete photo ${index + 1}`}
                      disabled={deleteImageMutation.isPending}
                      onClick={() => {
                        if (editingId && window.confirm('Delete this painting photo?')) {
                          deleteImageMutation.mutate({ paintingId: editingId, imageId: image.id });
                        }
                      }}
                    >Remove</button>
                  </div>
                </div>
              ))}
            </section>
          )}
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
                          if (window.confirm(`Delete "${painting.title}" and its stored photos?`)) deleteMutation.mutate(painting.id);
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
