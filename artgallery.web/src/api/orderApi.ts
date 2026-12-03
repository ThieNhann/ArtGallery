import { apiClient } from './client';
import type { CreateOrderInput, Order } from '../types/api';

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const { data } = await apiClient.post<Order>('/api/orders', input);
  return data;
}

export async function getMyOrders(): Promise<Order[]> {
  const { data } = await apiClient.get<Order[]>('/api/orders');
  return data;
}
