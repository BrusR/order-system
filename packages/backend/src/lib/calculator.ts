import { OrderItem } from '../types/order';

/**
 * Calculates the total cost of an order.
 * Sum of (quantity × unitPrice) for each item, rounded to 2 decimal places.
 */
export function calculateOrderTotal(items: OrderItem[]): number {
  const total = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  return Math.round(total * 100) / 100;
}
