import { calculateOrderTotal } from '../../src/lib/calculator';
import { OrderItem } from '../../src/types/order';

describe('calculateOrderTotal', () => {
  it('should return 0 for an empty items array', () => {
    expect(calculateOrderTotal([])).toBe(0);
  });

  it('should calculate total for a single item', () => {
    const items: OrderItem[] = [
      { productName: 'Pizza', quantity: 2, unitPrice: 12.50 },
    ];
    expect(calculateOrderTotal(items)).toBe(25.00);
  });

  it('should calculate total for multiple items', () => {
    const items: OrderItem[] = [
      { productName: 'Pizza', quantity: 2, unitPrice: 12.50 },
      { productName: 'Soda', quantity: 3, unitPrice: 2.99 },
      { productName: 'Salad', quantity: 1, unitPrice: 8.75 },
    ];
    // 25.00 + 8.97 + 8.75 = 42.72
    expect(calculateOrderTotal(items)).toBe(42.72);
  });

  it('should round result to 2 decimal places', () => {
    const items: OrderItem[] = [
      { productName: 'Item A', quantity: 3, unitPrice: 1.33 },
    ];
    // 3 * 1.33 = 3.99
    expect(calculateOrderTotal(items)).toBe(3.99);
  });

  it('should handle floating-point rounding correctly', () => {
    const items: OrderItem[] = [
      { productName: 'Item A', quantity: 1, unitPrice: 0.1 },
      { productName: 'Item B', quantity: 1, unitPrice: 0.2 },
    ];
    // 0.1 + 0.2 = 0.30 (not 0.30000000000000004)
    expect(calculateOrderTotal(items)).toBe(0.3);
  });

  it('should handle large quantities and prices', () => {
    const items: OrderItem[] = [
      { productName: 'Bulk Item', quantity: 10000, unitPrice: 999999.99 },
    ];
    expect(calculateOrderTotal(items)).toBe(9999999900);
  });

  it('should handle minimum valid values', () => {
    const items: OrderItem[] = [
      { productName: 'Cheap Item', quantity: 1, unitPrice: 0.01 },
    ];
    expect(calculateOrderTotal(items)).toBe(0.01);
  });
});
