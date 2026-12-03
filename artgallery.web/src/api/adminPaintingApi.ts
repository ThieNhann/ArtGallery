import { apiClient } from './client';
import type { AdminCategory, AdminPainting, AdminPaintingInput } from '../types/api';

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

export async function deleteAdminPainting(id: string): Promise<void> {
  await apiClient.delete(`/api/admin/paintings/${id}`);
}
