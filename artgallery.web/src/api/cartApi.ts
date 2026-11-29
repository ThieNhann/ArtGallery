import { apiClient } from './client';
import type { Cart } from '../types/api';

export async function getCart(signal?: AbortSignal): Promise<Cart> {
  const { data } = await apiClient.get<Cart>('/api/cart', { signal });
  return data;
}

export async function addCartItem(paintingId: string): Promise<Cart> {
  const { data } = await apiClient.post<Cart>('/api/cart/items', { paintingId });
  return data;
}

export async function removeCartItem(paintingId: string): Promise<void> {
  await apiClient.delete(`/api/cart/items/${paintingId}`);
}

export async function clearCart(): Promise<void> {
  await apiClient.delete('/api/cart');
}
