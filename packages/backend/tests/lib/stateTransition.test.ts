/**
 * Property 5: State transition enforcement
 *
 * Feature: order-management, Property 5: State transition enforcement
 *
 * For any pair of (currentStatus, targetStatus) from the set of OrderStatus values,
 * the state transition validation SHALL accept the transition if and only if it follows
 * the sequence pendiente→confirmado→en_camino→entregado.
 *
 * **Validates: Requirements 4.1, 4.3, 4.4**
 */

import { validateStatusTransition } from '../../src/lib/validation';
import { OrderStatus } from '../../src/types/order';

describe('Property 5: State transition enforcement', () => {
  const ALL_STATUSES: OrderStatus[] = ['pendiente', 'confirmado', 'en_camino', 'entregado'];

  const VALID_TRANSITIONS: [OrderStatus, OrderStatus][] = [
    ['pendiente', 'confirmado'],
    ['confirmado', 'en_camino'],
    ['en_camino', 'entregado'],
  ];

  function isValidTransition(current: OrderStatus, target: OrderStatus): boolean {
    return VALID_TRANSITIONS.some(
      ([validCurrent, validTarget]) => validCurrent === current && validTarget === target
    );
  }

  // Test all 16 combinations exhaustively
  describe('Exhaustive enumeration of all 16 (currentStatus, targetStatus) combinations', () => {
    for (const currentStatus of ALL_STATUSES) {
      for (const targetStatus of ALL_STATUSES) {
        const shouldBeValid = isValidTransition(currentStatus, targetStatus);

        if (shouldBeValid) {
          it(`should ACCEPT transition: ${currentStatus} → ${targetStatus}`, () => {
            const result = validateStatusTransition(currentStatus, targetStatus);
            expect(result.valid).toBe(true);
            expect(result.errors).toHaveLength(0);
          });
        } else {
          it(`should REJECT transition: ${currentStatus} → ${targetStatus}`, () => {
            const result = validateStatusTransition(currentStatus, targetStatus);
            expect(result.valid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
          });
        }
      }
    }
  });

  // Verify exactly 3 valid transitions exist out of 16 total combinations
  describe('Transition count verification', () => {
    it('should have exactly 3 valid transitions out of 16 total combinations', () => {
      let validCount = 0;
      let invalidCount = 0;

      for (const currentStatus of ALL_STATUSES) {
        for (const targetStatus of ALL_STATUSES) {
          const result = validateStatusTransition(currentStatus, targetStatus);
          if (result.valid) {
            validCount++;
          } else {
            invalidCount++;
          }
        }
      }

      expect(validCount).toBe(3);
      expect(invalidCount).toBe(13);
      expect(validCount + invalidCount).toBe(16);
    });
  });

  // Verify self-transitions are always rejected
  describe('Self-transitions are rejected', () => {
    for (const status of ALL_STATUSES) {
      it(`should reject self-transition: ${status} → ${status}`, () => {
        const result = validateStatusTransition(status, status);
        expect(result.valid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);
      });
    }
  });

  // Verify backward transitions are always rejected
  describe('Backward transitions are rejected', () => {
    const BACKWARD_TRANSITIONS: [OrderStatus, OrderStatus][] = [
      ['confirmado', 'pendiente'],
      ['en_camino', 'pendiente'],
      ['en_camino', 'confirmado'],
      ['entregado', 'pendiente'],
      ['entregado', 'confirmado'],
      ['entregado', 'en_camino'],
    ];

    for (const [current, target] of BACKWARD_TRANSITIONS) {
      it(`should reject backward transition: ${current} → ${target}`, () => {
        const result = validateStatusTransition(current, target);
        expect(result.valid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);
      });
    }
  });

  // Verify skip transitions are rejected
  describe('Skip transitions are rejected', () => {
    const SKIP_TRANSITIONS: [OrderStatus, OrderStatus][] = [
      ['pendiente', 'en_camino'],
      ['pendiente', 'entregado'],
      ['confirmado', 'entregado'],
    ];

    for (const [current, target] of SKIP_TRANSITIONS) {
      it(`should reject skip transition: ${current} → ${target}`, () => {
        const result = validateStatusTransition(current, target);
        expect(result.valid).toBe(false);
        expect(result.errors.length).toBeGreaterThan(0);
      });
    }
  });

  // Verify error messages contain transition context
  describe('Error messages are descriptive', () => {
    it('should include current and target status in error message for invalid transitions', () => {
      const result = validateStatusTransition('pendiente', 'entregado');
      expect(result.errors[0]).toContain('pendiente');
      expect(result.errors[0]).toContain('entregado');
    });

    it('should mention that entregado orders cannot change state', () => {
      const result = validateStatusTransition('entregado', 'pendiente');
      expect(result.errors[0]).toContain('entregado');
    });
  });
});
