/**
 * Order Management System - TypeScript Types
 *
 * Defines all types and interfaces for the order management system,
 * including domain models, API request/response types, and DynamoDB record structure.
 */

/** Valid order statuses following the linear state machine */
export type OrderStatus = 'pendiente' | 'confirmado' | 'en_camino' | 'entregado';

/** Individual item within an order */
export interface OrderItem {
  /** Product name, 1-200 chars, non-empty */
  productName: string;
  /** Quantity, integer between 1-10000 */
  quantity: number;
  /** Unit price, between 0.00-999999.99 */
  unitPrice: number;
}

/** Full order entity */
export interface Order {
  /** Unique identifier (ULID) */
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

/** Summary view of an order for list endpoints */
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
  /** Breakdown of orders by status */
  ordersByStatus: Record<OrderStatus, number>;
  /** Sum of all order totals for today, 2 decimal precision */
  totalRevenue: number;
}

/** Request body for creating a new order */
export interface CreateOrderRequest {
  customerName: string;
  deliveryAddress: string;
  items: OrderItem[];
}

/** Request body for updating an order's status */
export interface UpdateStatusRequest {
  status: OrderStatus;
}

/** DynamoDB record structure for a single-table design */
export interface OrderRecord {
  /** Partition key: ORDER#<id> */
  PK: string;
  /** Sort key: METADATA */
  SK: string;
  /** GSI1 partition key: ALL_ORDERS (for listing all orders) */
  GSI1PK: string;
  /** GSI1 sort key: <createdAt>#<id> (for date-descending ordering) */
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
  /** Creation timestamp (ISO 8601) */
  createdAt: string;

  estimatedDelivery: string;
}
