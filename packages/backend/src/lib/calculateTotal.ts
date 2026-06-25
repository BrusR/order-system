import { OrderItem } from '../types';

export function calculateTotal(items: OrderItem[]): number {
  const sum = items.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);
  return Math.round(sum * 100) / 100;
}
