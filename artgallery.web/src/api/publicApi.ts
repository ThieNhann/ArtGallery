import axios from 'axios';
import { fallbackResponse } from '../data/fallbackCatalog';
import type { PaintingsQuery, PaintingsResponse } from '../types/api';
import { apiClient } from './client';

function isPaintingsResponse(value: unknown): value is PaintingsResponse {
  if (typeof value !== 'object' || value === null) return false;
  const response = value as Partial<PaintingsResponse>;
  return (
    Array.isArray(response.items) &&
    typeof response.page === 'number' &&
    typeof response.pageSize === 'number' &&
    typeof response.totalCount === 'number' &&
    typeof response.totalPages === 'number'
  );
}

export interface CatalogResult {
  response: PaintingsResponse;
  source: 'live' | 'seed';
}

export interface PublicSettings {
  shopName: string;
  artistName: string;
  artistBio: string | null;
  artistPhotoUrl: string | null;
  logoUrl: string | null;
  primaryColor: string | null;
  contactEmail: string | null;
  returnPolicy: string | null;
  flatShippingFee: number;
  reservationMinutes: number;
}

export async function getPublicSettings(): Promise<PublicSettings> {
  const { data } = await apiClient.get<PublicSettings>('/api/public/settings');
  return data;
}

export async function getPaintings(
  query: PaintingsQuery,
  signal?: AbortSignal,
): Promise<CatalogResult> {
  try {
    const { data } = await apiClient.get<unknown>('/api/public/paintings', {
      params: {
        page: query.page,
        pageSize: query.pageSize,
        search: query.search || undefined,
        medium: query.medium || undefined,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        order: query.order,
      },
      signal,
    });
    if (!isPaintingsResponse(data)) {
      throw new Error('The catalog response did not match the expected shape.');
    }
    return { response: data, source: 'live' };
  } catch (error) {
    if (axios.isCancel(error)) throw error;
    if (axios.isAxiosError(error) && !error.response) {
      return { response: fallbackResponse(query), source: 'seed' };
    }
    throw error;
  }
}