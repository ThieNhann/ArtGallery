import { apiClient } from './client';
import type { AdminSiteSettings, UpdateSiteSettingsInput } from '../types/api';

export async function getAdminSettings(): Promise<AdminSiteSettings> {
  const { data } = await apiClient.get<AdminSiteSettings>('/api/admin/settings');
  return data;
}

export async function updateAdminSettings(
  input: UpdateSiteSettingsInput,
): Promise<AdminSiteSettings> {
  const { data } = await apiClient.put<AdminSiteSettings>('/api/admin/settings', input);
  return data;
}
