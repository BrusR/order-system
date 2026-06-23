/**
 * Order Management System - TypeScript Types
 *
 * Defines all domain types for the order management system including
 * DynamoDB record structures with single-table design keys.
 */

/** Valid order statuses following the lifecycle: pendiente → confirmado → en_camino → entregado */
export type OrderStatus = 'pendiente' | 'confirmado' | 'en_camino' | 'entregado';

/** Individual item within an order */
export interface OrderItem {
  /** Product name, 1-200 chars, non-empty */
  productName: string;
  /** Quantity, integer between 1 and 10000 */
  quantity: number;
  /** Unit price, between 0.00 and 999999.99 */
  unitPrice: number;
}

/** Full order entity */
export interface Order {
  /** Unique order identifier (ULID) */
  id: string;
  /** Customer name, 1-200 chars, non-whitespace-only */
  customerName: string;
  /** Delivery address, 1-500 chars, non-whitespace-only */
  deliveryAddress: string;
  /** Order items, 1-100 items */
  items: OrderItem[];
  /** Current order status */
  status: OrderStatus;
  /** Order total with 2 decimal precision */
  total: number;
  /** Creation timestamp in ISO 8601 format */
  createdAt: string;
}

/** Summary view of an order for list responses */
export interface OrderSummary {
  id: string;
  customerName: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
}

/** Aggregated metrics for the current day */
export interface DailyMetrics {
  /** Total number of orders created today */
  totalOrders: number;
  /** Count of orders by each status */
  ordersByStatus: Record<OrderStatus, number>;
  /** Total revenue with 2 decimal precision */
  totalRevenue: number;
}

/** Request body for creating a new order */
export interface CreateOrderRequest {
  customerName: string;
  deliveryAddress: string;
  items: OrderItem[];
}

/** Request body for updating order status */
export interface UpdateStatusRequest {
  status: OrderStatus;
}

/** DynamoDB record structure using single-table design */
export interface OrderRecord {
  /** Partition key: ORDER#<id> */
  PK: string;
  /** Sort key: METADATA */
  SK: string;
  /** GSI1 partition key: ALL_ORDERS (for listing all orders) */
  GSI1PK: string;
  /** GSI1 sort key: <createdAt>#<id> (for ordering by date) */
  GSI1SK: string;
  /** GSI2 partition key: DATE#<YYYY-MM-DD> (for daily metrics) */
  GSI2PK: string;
  /** GSI2 sort key: ORDER#<id> */
  GSI2SK: string;
  /** Order ID */
  id: string;
  /** Customer name */
  customerName: string;
  /** Delivery address */
  deliveryAddress: string;
  /** Order items */
  items: OrderItem[];
  /** Current order status */
  status: OrderStatus;
  /** Order total */
  total: number;
  /** ISO 8601 creation timestamp */
  createdAt: string;
}
