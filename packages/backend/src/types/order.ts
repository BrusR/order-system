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
  createdDate: string;
}

export interface CreateOrderRequest {
  customerName: string;
  deliveryAddress: string;
  items: OrderItem[];
}

export const STATUS_SEQUENCE: OrderStatus[] = [
  'pendiente',
  'confirmado',
  'en_camino',
  'entregado'
];
