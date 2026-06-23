import * as fc from 'fast-check';
import {
  validateCreateOrderInput,
  validateOrderId,
  validateStatusTransition,
  ValidationResult,
} from '../../src/lib/validation';

describe('validateCreateOrderInput', () => {
  const validInput = {
    customerName: 'Juan Pérez',
    deliveryAddress: 'Calle 123, Ciudad',
    items: [
      { productName: 'Pizza Margarita', quantity: 2, unitPrice: 12.5 },
    ],
  };

  it('should accept valid input', () => {
    const result = validateCreateOrderInput(validInput);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject null input', () => {
    const result = validateCreateOrderInput(null);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('should reject undefined input', () => {
    const result = validateCreateOrderInput(undefined);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  describe('customerName validation', () => {
    it('should reject missing customerName', () => {
      const input = { ...validInput, customerName: undefined };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('customerName'))).toBe(true);
    });

    it('should reject empty customerName', () => {
      const input = { ...validInput, customerName: '' };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('customerName'))).toBe(true);
    });

    it('should reject whitespace-only customerName', () => {
      const input = { ...validInput, customerName: '   \t\n  ' };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('customerName'))).toBe(true);
    });

    it('should reject customerName over 200 chars', () => {
      const input = { ...validInput, customerName: 'a'.repeat(201) };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('customerName'))).toBe(true);
    });

    it('should accept customerName at exactly 200 chars', () => {
      const input = { ...validInput, customerName: 'a'.repeat(200) };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(true);
    });
  });

  describe('deliveryAddress validation', () => {
    it('should reject missing deliveryAddress', () => {
      const input = { ...validInput, deliveryAddress: undefined };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('deliveryAddress'))).toBe(true);
    });

    it('should reject empty deliveryAddress', () => {
      const input = { ...validInput, deliveryAddress: '' };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('deliveryAddress'))).toBe(true);
    });

    it('should reject whitespace-only deliveryAddress', () => {
      const input = { ...validInput, deliveryAddress: '    ' };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('deliveryAddress'))).toBe(true);
    });

    it('should reject deliveryAddress over 500 chars', () => {
      const input = { ...validInput, deliveryAddress: 'x'.repeat(501) };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('deliveryAddress'))).toBe(true);
    });

    it('should accept deliveryAddress at exactly 500 chars', () => {
      const input = { ...validInput, deliveryAddress: 'x'.repeat(500) };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(true);
    });
  });

  describe('items validation', () => {
    it('should reject missing items', () => {
      const input = { customerName: 'Test', deliveryAddress: 'Address' };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('items'))).toBe(true);
    });

    it('should reject empty items array', () => {
      const input = { ...validInput, items: [] };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('items'))).toBe(true);
    });

    it('should reject items array over 100 elements', () => {
      const items = Array.from({ length: 101 }, (_, i) => ({
        productName: `Product ${i}`,
        quantity: 1,
        unitPrice: 10.0,
      }));
      const input = { ...validInput, items };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('items'))).toBe(true);
    });

    it('should accept items array at exactly 100 elements', () => {
      const items = Array.from({ length: 100 }, (_, i) => ({
        productName: `Product ${i}`,
        quantity: 1,
        unitPrice: 10.0,
      }));
      const input = { ...validInput, items };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(true);
    });

    it('should reject item with empty productName', () => {
      const input = {
        ...validInput,
        items: [{ productName: '', quantity: 1, unitPrice: 10.0 }],
      };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('productName'))).toBe(true);
    });

    it('should reject item with whitespace-only productName', () => {
      const input = {
        ...validInput,
        items: [{ productName: '   ', quantity: 1, unitPrice: 10.0 }],
      };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('productName'))).toBe(true);
    });

    it('should reject item with productName over 200 chars', () => {
      const input = {
        ...validInput,
        items: [{ productName: 'p'.repeat(201), quantity: 1, unitPrice: 10.0 }],
      };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('productName'))).toBe(true);
    });

    it('should reject item with quantity 0', () => {
      const input = {
        ...validInput,
        items: [{ productName: 'Test', quantity: 0, unitPrice: 10.0 }],
      };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('quantity'))).toBe(true);
    });

    it('should reject item with quantity over 10000', () => {
      const input = {
        ...validInput,
        items: [{ productName: 'Test', quantity: 10001, unitPrice: 10.0 }],
      };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('quantity'))).toBe(true);
    });

    it('should reject item with non-integer quantity', () => {
      const input = {
        ...validInput,
        items: [{ productName: 'Test', quantity: 1.5, unitPrice: 10.0 }],
      };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('quantity'))).toBe(true);
    });

    it('should reject item with negative unitPrice', () => {
      const input = {
        ...validInput,
        items: [{ productName: 'Test', quantity: 1, unitPrice: -1 }],
      };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('unitPrice'))).toBe(true);
    });

    it('should reject item with unitPrice over 999999.99', () => {
      const input = {
        ...validInput,
        items: [{ productName: 'Test', quantity: 1, unitPrice: 1000000 }],
      };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('unitPrice'))).toBe(true);
    });

    it('should accept item with unitPrice 0.00', () => {
      const input = {
        ...validInput,
        items: [{ productName: 'Free Sample', quantity: 1, unitPrice: 0 }],
      };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(true);
    });

    it('should accept item with quantity 1 and 10000', () => {
      const input = {
        ...validInput,
        items: [
          { productName: 'Min Qty', quantity: 1, unitPrice: 10.0 },
          { productName: 'Max Qty', quantity: 10000, unitPrice: 10.0 },
        ],
      };
      const result = validateCreateOrderInput(input);
      expect(result.valid).toBe(true);
    });
  });
});

describe('validateOrderId', () => {
  it('should accept a valid ULID', () => {
    const result = validateOrderId('01ARZ3NDEKTSV4RRFFQ69G5FAV');
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject an empty string', () => {
    const result = validateOrderId('');
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('should reject a string with only whitespace', () => {
    const result = validateOrderId('   ');
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('should reject a string with wrong length', () => {
    const result = validateOrderId('01ARZ3NDEKTSV4RRFFQ69G5FA'); // 25 chars
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('formato inválido'))).toBe(true);
  });

  it('should reject a string with lowercase letters', () => {
    const result = validateOrderId('01arz3ndektsv4rrffq69g5fav');
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('formato inválido'))).toBe(true);
  });

  it('should reject a string with special characters', () => {
    const result = validateOrderId('01ARZ3NDEKTSV4RRFFQ69G5FA!');
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('formato inválido'))).toBe(true);
  });
});

describe('validateStatusTransition', () => {
  it('should accept pendiente → confirmado', () => {
    const result = validateStatusTransition('pendiente', 'confirmado');
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should accept confirmado → en_camino', () => {
    const result = validateStatusTransition('confirmado', 'en_camino');
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should accept en_camino → entregado', () => {
    const result = validateStatusTransition('en_camino', 'entregado');
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject pendiente → en_camino (skipping step)', () => {
    const result = validateStatusTransition('pendiente', 'en_camino');
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('Transición inválida');
    expect(result.errors[0]).toContain('confirmado');
  });

  it('should reject pendiente → entregado (skipping steps)', () => {
    const result = validateStatusTransition('pendiente', 'entregado');
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('Transición inválida');
  });

  it('should reject confirmado → pendiente (backwards)', () => {
    const result = validateStatusTransition('confirmado', 'pendiente');
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('Transición inválida');
  });

  it('should reject entregado → any state (terminal state)', () => {
    const result = validateStatusTransition('entregado', 'pendiente');
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('ya fue entregado');
  });

  it('should reject same-state transition', () => {
    const result = validateStatusTransition('pendiente', 'pendiente');
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain('Transición inválida');
  });
});


// ============================================================================
// Property-Based Tests
// ============================================================================

describe('property tests', () => {
  // Feature: order-management, Property 3: Validation rejects invalid input
  // **Validates: Requirements 1.5, 1.6, 1.8, 7.1, 7.2, 7.3, 7.4, 7.5**
  describe('Property 3: Validation rejects invalid input', () => {
    // Generators for valid base fields (used to construct inputs with one invalid field)
    const validCustomerName = fc.string({ minLength: 1, maxLength: 200 })
      .filter((s) => s.trim().length > 0);
    const validDeliveryAddress = fc.string({ minLength: 1, maxLength: 500 })
      .filter((s) => s.trim().length > 0);
    const validProductName = fc.string({ minLength: 1, maxLength: 200 })
      .filter((s) => s.trim().length > 0);
    const validQuantity = fc.integer({ min: 1, max: 10000 });
    const validUnitPrice = fc.double({ min: 0, max: 999999.99, noNaN: true, noDefaultInfinity: true });
    const validItem = fc.record({
      productName: validProductName,
      quantity: validQuantity,
      unitPrice: validUnitPrice,
    });
    const validItems = fc.array(validItem, { minLength: 1, maxLength: 100 });

    // Strategy: generate an input where at least one field is invalid
    const invalidCustomerNameArb = fc.oneof(
      fc.constant(''),                                        // empty
      fc.stringOf(fc.constantFrom(' ', '\t', '\n'), { minLength: 1, maxLength: 10 }), // whitespace-only
      fc.string({ minLength: 201, maxLength: 250 }),          // oversized
    );

    const invalidDeliveryAddressArb = fc.oneof(
      fc.constant(''),                                        // empty
      fc.stringOf(fc.constantFrom(' ', '\t', '\n'), { minLength: 1, maxLength: 10 }), // whitespace-only
      fc.string({ minLength: 501, maxLength: 550 }),          // oversized
    );

    const invalidQuantityArb = fc.oneof(
      fc.constant(0),                                         // below min
      fc.integer({ min: -1000, max: 0 }),                     // negative or zero
      fc.integer({ min: 10001, max: 20000 }),                 // above max
      fc.double({ min: 1.1, max: 9999.9, noNaN: true, noDefaultInfinity: true })
        .filter((n) => !Number.isInteger(n)),                 // non-integer
    );

    const invalidUnitPriceArb = fc.oneof(
      fc.double({ min: -10000, max: -0.01, noNaN: true, noDefaultInfinity: true }), // negative
      fc.double({ min: 1000000, max: 2000000, noNaN: true, noDefaultInfinity: true }), // over max
    );

    it('rejects input with invalid customerName', () => {
      fc.assert(
        fc.property(
          invalidCustomerNameArb,
          validDeliveryAddress,
          validItems,
          (customerName, deliveryAddress, items) => {
            const result = validateCreateOrderInput({ customerName, deliveryAddress, items });
            expect(result.valid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('rejects input with invalid deliveryAddress', () => {
      fc.assert(
        fc.property(
          validCustomerName,
          invalidDeliveryAddressArb,
          validItems,
          (customerName, deliveryAddress, items) => {
            const result = validateCreateOrderInput({ customerName, deliveryAddress, items });
            expect(result.valid).toBe(false);
            expect(result.errors.length).toBeGreaterThan(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('rejects input with invalid item quantity', () => {
      fc.assert(
        fc.property(
          validCustomerName,
          validDeliveryAddress,
          invalidQuantityArb,
          validProductName,
          validUnitPrice,
          (customerName, deliveryAddress, quantity, productName, unitPrice) => {
            const items = [{ productName, quantity, unitPrice }];
            const result = validateCreateOrderInput({ customerName, deliveryAddress, items });
            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.includes('quantity'))).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('rejects input with invalid item unitPrice', () => {
      fc.assert(
        fc.property(
          validCustomerName,
          validDeliveryAddress,
          invalidUnitPriceArb,
          validProductName,
          validQuantity,
          (customerName, deliveryAddress, unitPrice, productName, quantity) => {
            const items = [{ productName, quantity, unitPrice }];
            const result = validateCreateOrderInput({ customerName, deliveryAddress, items });
            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.includes('unitPrice'))).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('rejects input with empty items array', () => {
      fc.assert(
        fc.property(
          validCustomerName,
          validDeliveryAddress,
          (customerName, deliveryAddress) => {
            const result = validateCreateOrderInput({ customerName, deliveryAddress, items: [] });
            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.includes('items'))).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('rejects input with more than 100 items', () => {
      fc.assert(
        fc.property(
          validCustomerName,
          validDeliveryAddress,
          fc.integer({ min: 101, max: 110 }),
          (customerName, deliveryAddress, count) => {
            const items = Array.from({ length: count }, (_, i) => ({
              productName: `Product ${i}`,
              quantity: 1,
              unitPrice: 10.0,
            }));
            const result = validateCreateOrderInput({ customerName, deliveryAddress, items });
            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.includes('items'))).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  // Feature: order-management, Property 4: Validation accepts valid input
  // **Validates: Requirements 7.1, 7.2, 7.3, 7.4**
  describe('Property 4: Validation accepts valid input', () => {
    const validCustomerName = fc.string({ minLength: 1, maxLength: 200 })
      .filter((s) => s.trim().length > 0);
    const validDeliveryAddress = fc.string({ minLength: 1, maxLength: 500 })
      .filter((s) => s.trim().length > 0);
    const validProductName = fc.string({ minLength: 1, maxLength: 200 })
      .filter((s) => s.trim().length > 0);
    const validQuantity = fc.integer({ min: 1, max: 10000 });
    const validUnitPrice = fc.double({ min: 0, max: 999999.99, noNaN: true, noDefaultInfinity: true });

    const validItem = fc.record({
      productName: validProductName,
      quantity: validQuantity,
      unitPrice: validUnitPrice,
    });

    const validInput = fc.record({
      customerName: validCustomerName,
      deliveryAddress: validDeliveryAddress,
      items: fc.array(validItem, { minLength: 1, maxLength: 100 }),
    });

    it('accepts any fully valid input', () => {
      fc.assert(
        fc.property(validInput, (input) => {
          const result = validateCreateOrderInput(input);
          expect(result.valid).toBe(true);
          expect(result.errors).toHaveLength(0);
        }),
        { numRuns: 100 }
      );
    });
  });

  // Feature: order-management, Property 9: Whitespace-only string rejection
  // **Validates: Requirements 7.1, 7.2, 7.3**
  describe('Property 9: Whitespace-only string rejection', () => {
    const whitespaceOnly = fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r'), { minLength: 1, maxLength: 50 });

    const validCustomerName = fc.string({ minLength: 1, maxLength: 200 })
      .filter((s) => s.trim().length > 0);
    const validDeliveryAddress = fc.string({ minLength: 1, maxLength: 500 })
      .filter((s) => s.trim().length > 0);
    const validProductName = fc.string({ minLength: 1, maxLength: 200 })
      .filter((s) => s.trim().length > 0);
    const validQuantity = fc.integer({ min: 1, max: 10000 });
    const validUnitPrice = fc.double({ min: 0, max: 999999.99, noNaN: true, noDefaultInfinity: true });

    it('rejects whitespace-only customerName', () => {
      fc.assert(
        fc.property(
          whitespaceOnly,
          validDeliveryAddress,
          validProductName,
          validQuantity,
          validUnitPrice,
          (customerName, deliveryAddress, productName, quantity, unitPrice) => {
            const input = {
              customerName,
              deliveryAddress,
              items: [{ productName, quantity, unitPrice }],
            };
            const result = validateCreateOrderInput(input);
            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.includes('customerName'))).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('rejects whitespace-only deliveryAddress', () => {
      fc.assert(
        fc.property(
          validCustomerName,
          whitespaceOnly,
          validProductName,
          validQuantity,
          validUnitPrice,
          (customerName, deliveryAddress, productName, quantity, unitPrice) => {
            const input = {
              customerName,
              deliveryAddress,
              items: [{ productName, quantity, unitPrice }],
            };
            const result = validateCreateOrderInput(input);
            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.includes('deliveryAddress'))).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('rejects whitespace-only productName in items', () => {
      fc.assert(
        fc.property(
          validCustomerName,
          validDeliveryAddress,
          whitespaceOnly,
          validQuantity,
          validUnitPrice,
          (customerName, deliveryAddress, productName, quantity, unitPrice) => {
            const input = {
              customerName,
              deliveryAddress,
              items: [{ productName, quantity, unitPrice }],
            };
            const result = validateCreateOrderInput(input);
            expect(result.valid).toBe(false);
            expect(result.errors.some((e) => e.includes('productName'))).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
