export type OrderStatus = 'pendiente' | 'confirmado' | 'en_camino' | 'entregado';

export interface OrderItem {
  description: string;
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
  updatedAt: string;
}

export interface OrderSummary {
  id: string;
  customerName: string;
  status: OrderStatus;
  deliveryAddress: string;
  createdAt: string;
}

export interface OrderDetail {
  id: string;
  customerName: string;
  deliveryAddress: string;
  items: OrderItem[];
  status: OrderStatus;
  total: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderRequest {
  customerName: string;
  deliveryAddress: string;
  items: OrderItem[];
}

export interface DailyMetrics {
  totalOrders: number;
  byStatus: {
    pendiente: number;
    confirmado: number;
    en_camino: number;
    entregado: number;
  };
  totalRevenue: number;
}
