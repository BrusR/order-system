import { apiRequest } from './apiClient';
import type {
  CreateOrderRequest,
  DailyMetrics,
  Order,
  OrderDetail,
  OrderSummary,
} from '../types/order';

export function createOrder(data: CreateOrderRequest): Promise<Order> {
  return apiRequest<Order>('POST', '/orders', data);
}

export function listOrders(): Promise<OrderSummary[]> {
  return apiRequest<OrderSummary[]>('GET', '/orders');
}

export function getOrder(id: string): Promise<OrderDetail> {
  return apiRequest<OrderDetail>('GET', `/orders/${id}`);
}

export function updateOrderStatus(
  id: string
): Promise<{ id: string; status: string; updatedAt: string }> {
  return apiRequest<{ id: string; status: string; updatedAt: string }>(
    'PATCH',
    `/orders/${id}/status`
  );
}

export function getDailyMetrics(): Promise<DailyMetrics> {
  return apiRequest<DailyMetrics>('GET', '/metrics/daily');
}
