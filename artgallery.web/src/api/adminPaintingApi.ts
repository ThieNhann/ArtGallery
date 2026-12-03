import { apiClient } from './client';
import type { AdminCategory, AdminPainting, AdminPaintingInput, PaintingImage } from '../types/api';

export async function getAdminPaintings(): Promise<AdminPainting[]> {
  const { data } = await apiClient.get<AdminPainting[]>('/api/admin/paintings');
  return data;
}

export async function getAdminCategories(): Promise<AdminCategory[]> {
  const { data } = await apiClient.get<AdminCategory[]>('/api/admin/paintings/categories');
  return data;
}

export async function createAdminPainting(input: AdminPaintingInput): Promise<AdminPainting> {
  const { data } = await apiClient.post<AdminPainting>('/api/admin/paintings', input);
  return data;
}

export async function updateAdminPainting(id: string, input: AdminPaintingInput): Promise<AdminPainting> {
  const { data } = await apiClient.put<AdminPainting>(`/api/admin/paintings/${id}`, input);
  return data;
}

export async function uploadAdminPaintingImages(id: string, files: File[]): Promise<PaintingImage[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  const { data } = await apiClient.post<PaintingImage[]>(
    `/api/admin/paintings/${id}/images`,
    formData,
    { timeout: 120_000 },
  );
  return data;
}

export async function deleteAdminPaintingImage(id: string, imageId: string): Promise<void> {
  await apiClient.delete(`/api/admin/paintings/${id}/images/${imageId}`);
}

export async function reorderAdminPaintingImages(id: string, imageIds: string[]): Promise<void> {
  await apiClient.put(`/api/admin/paintings/${id}/images/order`, { imageIds });
}

export async function deleteAdminPainting(id: string): Promise<void> {
  await apiClient.delete(`/api/admin/paintings/${id}`);
}
