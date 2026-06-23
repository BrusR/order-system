/**
 * Frontend API Client for Order Management System
 *
 * Type-safe API client with proper error handling.
 * Base URL configurable via NEXT_PUBLIC_API_URL environment variable.
 */

// --- Types ---

export type OrderStatus = 'pendiente' | 'confirmado' | 'en_camino' | 'entregado';

export interface OrderItem {
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  customerName: string;
  deliveryAddress: string;
  items: OrderItem[];
  status: OrderStatus;
  total: number;
  createdAt: string;
}

export interface OrderSummary {
  id: string;
  customerName: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
}

export interface DailyMetrics {
  totalOrders: number;
  ordersByStatus: Record<OrderStatus, number>;
  totalRevenue: number;
}

export interface CreateOrderRequest {
  customerName: string;
  deliveryAddress: string;
  items: OrderItem[];
}

export type ApiResponse<T> =
  | { success: true; data: T }
  | { success: false; error: string };

// --- Configuration ---

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// --- Helper ---

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    const body = await response.json();

    if (body.success) {
      return { success: true, data: body.data as T };
    }

    return { success: false, error: body.error || 'Error desconocido' };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Error de conexión con el servidor';
    return { success: false, error: message };
  }
}

// --- API Functions ---

export async function createOrder(
  data: CreateOrderRequest
): Promise<ApiResponse<Order>> {
  return request<Order>('/orders', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function listOrders(): Promise<ApiResponse<OrderSummary[]>> {
  return request<OrderSummary[]>('/orders', {
    method: 'GET',
  });
}

export async function getOrder(id: string): Promise<ApiResponse<Order>> {
  return request<Order>(`/orders/${encodeURIComponent(id)}`, {
    method: 'GET',
  });
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<ApiResponse<{ id: string; status: OrderStatus }>> {
  return request<{ id: string; status: OrderStatus }>(
    `/orders/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
}

export async function getDailyMetrics(): Promise<ApiResponse<DailyMetrics>> {
  return request<DailyMetrics>('/metrics/daily', {
    method: 'GET',
  });
}
