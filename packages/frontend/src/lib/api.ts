/**
 * Frontend API Client for Order Management System
 *
 * Type-safe HTTP client using native fetch API.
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

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// --- Configuration ---

const getBaseUrl = (): string => {
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) {
    throw new Error('NEXT_PUBLIC_API_URL environment variable is not configured');
  }
  // Remove trailing slash if present
  return url.replace(/\/+$/, '');
};

// --- Internal helpers ---

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<ApiResponse<T>> {
  try {
    const baseUrl = getBaseUrl();
    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    const body = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: body.error || `Request failed with status ${response.status}`,
      };
    }

    return {
      success: true,
      data: body.data as T,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'An unexpected error occurred',
    };
  }
}

// --- Public API functions ---

/**
 * Create a new order.
 * POST /orders
 */
export async function createOrder(data: CreateOrderRequest): Promise<ApiResponse<Order>> {
  return request<Order>('/orders', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/**
 * List all orders (max 50, sorted by createdAt descending).
 * GET /orders
 */
export async function listOrders(): Promise<ApiResponse<OrderSummary[]>> {
  return request<OrderSummary[]>('/orders');
}

/**
 * Get full details of a specific order.
 * GET /orders/{id}
 */
export async function getOrder(id: string): Promise<ApiResponse<Order>> {
  return request<Order>(`/orders/${encodeURIComponent(id)}`);
}

/**
 * Update the status of an order.
 * PATCH /orders/{id}/status
 */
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

/**
 * Get aggregated daily metrics.
 * GET /metrics/daily
 */
export async function getDailyMetrics(): Promise<ApiResponse<DailyMetrics>> {
  return request<DailyMetrics>('/metrics/daily');
}
