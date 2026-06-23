import {
  validateCreateOrderInput,
  validateOrderId,
  validateStatusTransition,
  ValidationResult,
} from '../../src/lib/validation';
import { OrderStatus } from '../../src/types/order';

describe('validateCreateOrderInput', () => {
  const validInput = {
    customerName: 'Juan Pérez',
    deliveryAddress: 'Calle 123, Ciudad',
    items: [{ productName: 'Pizza', quantity: 2, unitPrice: 10.5 }],
  };

  describe('valid inputs', () => {
    it('should accept a valid order input', () => {
      const result = validateCreateOrderInput(validInput);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should accept customerName with exactly 200 characters', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        customerName: 'a'.repeat(200),
      });
      expect(result.valid).toBe(true);
    });

    it('should accept deliveryAddress with exactly 500 characters', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        deliveryAddress: 'a'.repeat(500),
      });
      expect(result.valid).toBe(true);
    });

    it('should accept items array with 100 elements', () => {
      const items = Array.from({ length: 100 }, (_, i) => ({
        productName: `Product ${i}`,
        quantity: 1,
        unitPrice: 1.0,
      }));
      const result = validateCreateOrderInput({ ...validInput, items });
      expect(result.valid).toBe(true);
    });

    it('should accept quantity of 1 (minimum)', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        items: [{ productName: 'Item', quantity: 1, unitPrice: 5.0 }],
      });
      expect(result.valid).toBe(true);
    });

    it('should accept quantity of 10000 (maximum)', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        items: [{ productName: 'Item', quantity: 10000, unitPrice: 5.0 }],
      });
      expect(result.valid).toBe(true);
    });

    it('should accept unitPrice of 0.00 (minimum)', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        items: [{ productName: 'Free Item', quantity: 1, unitPrice: 0 }],
      });
      expect(result.valid).toBe(true);
    });

    it('should accept unitPrice of 999999.99 (maximum)', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        items: [{ productName: 'Expensive', quantity: 1, unitPrice: 999999.99 }],
      });
      expect(result.valid).toBe(true);
    });
  });

  describe('invalid inputs - top level', () => {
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

    it('should reject non-object input', () => {
      const result = validateCreateOrderInput('string');
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });
  });

  describe('invalid inputs - customerName', () => {
    it('should reject missing customerName', () => {
      const { customerName, ...rest } = validInput;
      const result = validateCreateOrderInput(rest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('customerName'))).toBe(true);
    });

    it('should reject empty customerName', () => {
      const result = validateCreateOrderInput({ ...validInput, customerName: '' });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('customerName'))).toBe(true);
    });

    it('should reject whitespace-only customerName', () => {
      const result = validateCreateOrderInput({ ...validInput, customerName: '   ' });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('customerName'))).toBe(true);
    });

    it('should reject customerName over 200 characters', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        customerName: 'a'.repeat(201),
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('customerName'))).toBe(true);
    });

    it('should reject non-string customerName', () => {
      const result = validateCreateOrderInput({ ...validInput, customerName: 123 });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('customerName'))).toBe(true);
    });
  });

  describe('invalid inputs - deliveryAddress', () => {
    it('should reject missing deliveryAddress', () => {
      const { deliveryAddress, ...rest } = validInput;
      const result = validateCreateOrderInput(rest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('deliveryAddress'))).toBe(true);
    });

    it('should reject empty deliveryAddress', () => {
      const result = validateCreateOrderInput({ ...validInput, deliveryAddress: '' });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('deliveryAddress'))).toBe(true);
    });

    it('should reject whitespace-only deliveryAddress', () => {
      const result = validateCreateOrderInput({ ...validInput, deliveryAddress: '\t\n ' });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('deliveryAddress'))).toBe(true);
    });

    it('should reject deliveryAddress over 500 characters', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        deliveryAddress: 'a'.repeat(501),
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('deliveryAddress'))).toBe(true);
    });
  });

  describe('invalid inputs - items', () => {
    it('should reject missing items', () => {
      const { items, ...rest } = validInput;
      const result = validateCreateOrderInput(rest);
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('items'))).toBe(true);
    });

    it('should reject non-array items', () => {
      const result = validateCreateOrderInput({ ...validInput, items: 'not-array' });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('items'))).toBe(true);
    });

    it('should reject empty items array', () => {
      const result = validateCreateOrderInput({ ...validInput, items: [] });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('items'))).toBe(true);
    });

    it('should reject items array with more than 100 elements', () => {
      const items = Array.from({ length: 101 }, (_, i) => ({
        productName: `Product ${i}`,
        quantity: 1,
        unitPrice: 1.0,
      }));
      const result = validateCreateOrderInput({ ...validInput, items });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('items'))).toBe(true);
    });
  });

  describe('invalid inputs - item fields', () => {
    it('should reject item with empty productName', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        items: [{ productName: '', quantity: 1, unitPrice: 5.0 }],
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('productName'))).toBe(true);
    });

    it('should reject item with whitespace-only productName', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        items: [{ productName: '   ', quantity: 1, unitPrice: 5.0 }],
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('productName'))).toBe(true);
    });

    it('should reject item with productName over 200 chars', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        items: [{ productName: 'x'.repeat(201), quantity: 1, unitPrice: 5.0 }],
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('productName'))).toBe(true);
    });

    it('should reject item with non-integer quantity', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        items: [{ productName: 'Item', quantity: 2.5, unitPrice: 5.0 }],
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('quantity'))).toBe(true);
    });

    it('should reject item with quantity 0', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        items: [{ productName: 'Item', quantity: 0, unitPrice: 5.0 }],
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('quantity'))).toBe(true);
    });

    it('should reject item with quantity over 10000', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        items: [{ productName: 'Item', quantity: 10001, unitPrice: 5.0 }],
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('quantity'))).toBe(true);
    });

    it('should reject item with negative unitPrice', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        items: [{ productName: 'Item', quantity: 1, unitPrice: -1 }],
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('unitPrice'))).toBe(true);
    });

    it('should reject item with unitPrice over 999999.99', () => {
      const result = validateCreateOrderInput({
        ...validInput,
        items: [{ productName: 'Item', quantity: 1, unitPrice: 1000000 }],
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.includes('unitPrice'))).toBe(true);
    });
  });

  describe('multiple errors', () => {
    it('should collect errors from multiple fields', () => {
      const result = validateCreateOrderInput({
        customerName: '',
        deliveryAddress: '',
        items: [],
      });
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThanOrEqual(3);
    });
  });
});

describe('validateOrderId', () => {
  it('should accept a valid ULID', () => {
    // Valid ULID example: 01ARZ3NDEKTSV4RRFFQ69G5FAV
    const result = validateOrderId('01ARZ3NDEKTSV4RRFFQ69G5FAV');
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should accept lowercase ULID', () => {
    const result = validateOrderId('01arz3ndektsv4rrffq69g5fav');
    expect(result.valid).toBe(true);
  });

  it('should reject empty string', () => {
    const result = validateOrderId('');
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('should reject ID shorter than 26 characters', () => {
    const result = validateOrderId('01ARZ3NDEKTSV4RRFFQ69G5F');
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('26'))).toBe(true);
  });

  it('should reject ID longer than 26 characters', () => {
    const result = validateOrderId('01ARZ3NDEKTSV4RRFFQ69G5FAVX');
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('26'))).toBe(true);
  });

  it('should reject ID with invalid Crockford Base32 characters (I, L, O, U)', () => {
    // 'I' is not valid in Crockford Base32
    const result = validateOrderId('01ARZ3NDIKTSV4RRFFQ69G5FAV');
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('ULID'))).toBe(true);
  });

  it('should reject ID with special characters', () => {
    const result = validateOrderId('01ARZ3NDEKTSV4RRFFQ69G5FA!');
    expect(result.valid).toBe(false);
  });

  it('should reject whitespace-only string', () => {
    const result = validateOrderId('   ');
    expect(result.valid).toBe(false);
  });
});

describe('validateStatusTransition', () => {
  describe('valid transitions', () => {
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
  });

  describe('invalid transitions', () => {
    it('should reject pendiente → en_camino (skipping confirmado)', () => {
      const result = validateStatusTransition('pendiente', 'en_camino');
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should reject pendiente → entregado (skipping steps)', () => {
      const result = validateStatusTransition('pendiente', 'entregado');
      expect(result.valid).toBe(false);
    });

    it('should reject confirmado → entregado (skipping en_camino)', () => {
      const result = validateStatusTransition('confirmado', 'entregado');
      expect(result.valid).toBe(false);
    });

    it('should reject backward transition confirmado → pendiente', () => {
      const result = validateStatusTransition('confirmado', 'pendiente');
      expect(result.valid).toBe(false);
    });

    it('should reject backward transition en_camino → confirmado', () => {
      const result = validateStatusTransition('en_camino', 'confirmado');
      expect(result.valid).toBe(false);
    });

    it('should reject backward transition entregado → en_camino', () => {
      const result = validateStatusTransition('entregado', 'en_camino');
      expect(result.valid).toBe(false);
    });

    it('should reject same-state transition pendiente → pendiente', () => {
      const result = validateStatusTransition('pendiente', 'pendiente');
      expect(result.valid).toBe(false);
    });

    it('should reject transition from entregado (terminal state)', () => {
      const result = validateStatusTransition('entregado', 'pendiente');
      expect(result.valid).toBe(false);
    });
  });
});
