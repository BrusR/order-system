import { calculateOrderTotal } from '../../src/lib/calculator';
import fc from 'fast-check';

describe('calculateOrderTotal', () => {
  // Unit tests
  describe('unit tests', () => {
    it('should return 0 for an empty items array', () => {
      expect(calculateOrderTotal([])).toBe(0);
    });

    it('should calculate total for a single item', () => {
      const items = [{ productName: 'Pizza', quantity: 2, unitPrice: 10.5 }];
      expect(calculateOrderTotal(items)).toBe(21.0);
    });

    it('should calculate total for multiple items', () => {
      const items = [
        { productName: 'Pizza', quantity: 2, unitPrice: 10.5 },
        { productName: 'Soda', quantity: 3, unitPrice: 2.75 },
      ];
      // 2*10.5 + 3*2.75 = 21 + 8.25 = 29.25
      expect(calculateOrderTotal(items)).toBe(29.25);
    });

    it('should round to 2 decimal places', () => {
      const items = [
        { productName: 'Item A', quantity: 3, unitPrice: 0.1 },
        { productName: 'Item B', quantity: 3, unitPrice: 0.2 },
      ];
      // 3*0.1 + 3*0.2 = 0.3 + 0.6 = 0.9
      expect(calculateOrderTotal(items)).toBe(0.9);
    });

    it('should handle floating point precision correctly', () => {
      const items = [
        { productName: 'Item', quantity: 1, unitPrice: 0.1 },
        { productName: 'Item', quantity: 1, unitPrice: 0.2 },
      ];
      // 0.1 + 0.2 in JS = 0.30000000000000004, should round to 0.3
      expect(calculateOrderTotal(items)).toBe(0.3);
    });

    it('should handle large quantities and prices', () => {
      const items = [
        { productName: 'Expensive', quantity: 10000, unitPrice: 999999.99 },
      ];
      expect(calculateOrderTotal(items)).toBe(9999999900);
    });
  });

  // Property-based tests
  describe('property tests', () => {
    /**
     * Feature: order-management, Property 1: Order total calculation
     * **Validates: Requirements 1.4**
     */
    it('should equal sum of (quantity × unitPrice) for each item, rounded to 2 decimals', () => {
      const orderItemArb = fc.record({
        productName: fc.string({ minLength: 1, maxLength: 200 }),
        quantity: fc.integer({ min: 1, max: 10000 }),
        unitPrice: fc.double({ min: 0, max: 999999.99, noNaN: true, noDefaultInfinity: true }),
      }).map(item => ({
        ...item,
        unitPrice: Math.round(item.unitPrice * 100) / 100,
      }));

      fc.assert(
        fc.property(
          fc.array(orderItemArb, { minLength: 1, maxLength: 100 }),
          (items) => {
            const result = calculateOrderTotal(items);
            const expectedRaw = items.reduce(
              (sum, item) => sum + item.quantity * item.unitPrice,
              0
            );
            const expected = Math.round(expectedRaw * 100) / 100;
            expect(result).toBe(expected);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should always return a non-negative number', () => {
      const orderItemArb = fc.record({
        productName: fc.string({ minLength: 1, maxLength: 200 }),
        quantity: fc.integer({ min: 1, max: 10000 }),
        unitPrice: fc.double({ min: 0, max: 999999.99, noNaN: true, noDefaultInfinity: true }),
      }).map(item => ({
        ...item,
        unitPrice: Math.round(item.unitPrice * 100) / 100,
      }));

      fc.assert(
        fc.property(
          fc.array(orderItemArb, { minLength: 0, maxLength: 100 }),
          (items) => {
            const result = calculateOrderTotal(items);
            expect(result).toBeGreaterThanOrEqual(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should have at most 2 decimal places', () => {
      const orderItemArb = fc.record({
        productName: fc.string({ minLength: 1, maxLength: 200 }),
        quantity: fc.integer({ min: 1, max: 10000 }),
        unitPrice: fc.double({ min: 0, max: 999999.99, noNaN: true, noDefaultInfinity: true }),
      }).map(item => ({
        ...item,
        unitPrice: Math.round(item.unitPrice * 100) / 100,
      }));

      fc.assert(
        fc.property(
          fc.array(orderItemArb, { minLength: 1, maxLength: 100 }),
          (items) => {
            const result = calculateOrderTotal(items);
            const decimalPart = result.toString().split('.')[1];
            if (decimalPart) {
              expect(decimalPart.length).toBeLessThanOrEqual(2);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
