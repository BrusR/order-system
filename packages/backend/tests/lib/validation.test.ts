import { validateCreateOrderRequest } from '../../src/lib/validation';
import { ValidationError } from '../../src/lib/errors';

describe('validateCreateOrderRequest', () => {
  const validRequest = {
    customerName: 'Juan Pérez',
    deliveryAddress: 'Calle 123, Ciudad',
    items: [
      { description: 'Pizza', quantity: 2, unitPrice: 10.5 },
    ],
  };

  it('should return validated CreateOrderRequest for valid input', () => {
    const result = validateCreateOrderRequest(validRequest);

    expect(result).toEqual({
      customerName: 'Juan Pérez',
      deliveryAddress: 'Calle 123, Ciudad',
      items: [{ description: 'Pizza', quantity: 2, unitPrice: 10.5 }],
    });
  });

  it('should trim customerName and deliveryAddress', () => {
    const result = validateCreateOrderRequest({
      ...validRequest,
      customerName: '  Ana López  ',
      deliveryAddress: '  Av. Principal 456  ',
    });

    expect(result.customerName).toBe('Ana López');
    expect(result.deliveryAddress).toBe('Av. Principal 456');
  });

  it('should throw ValidationError when body is null', () => {
    expect(() => validateCreateOrderRequest(null)).toThrow(ValidationError);
  });

  it('should throw ValidationError when body is not an object', () => {
    expect(() => validateCreateOrderRequest('string')).toThrow(ValidationError);
  });

  it('should throw when customerName is missing', () => {
    const { customerName, ...rest } = validRequest;
    expect(() => validateCreateOrderRequest(rest)).toThrow(
      'El campo nombre del cliente es obligatorio'
    );
  });

  it('should throw when customerName is empty string', () => {
    expect(() =>
      validateCreateOrderRequest({ ...validRequest, customerName: '' })
    ).toThrow('El campo nombre del cliente es obligatorio');
  });

  it('should throw when customerName is only whitespace', () => {
    expect(() =>
      validateCreateOrderRequest({ ...validRequest, customerName: '   ' })
    ).toThrow('El campo nombre del cliente es obligatorio');
  });

  it('should throw when deliveryAddress is missing', () => {
    const { deliveryAddress, ...rest } = validRequest;
    expect(() => validateCreateOrderRequest(rest)).toThrow(
      'El campo dirección de entrega es obligatorio'
    );
  });

  it('should throw when deliveryAddress is empty string', () => {
    expect(() =>
      validateCreateOrderRequest({ ...validRequest, deliveryAddress: '' })
    ).toThrow('El campo dirección de entrega es obligatorio');
  });

  it('should throw when items is missing', () => {
    const { items, ...rest } = validRequest;
    expect(() => validateCreateOrderRequest(rest)).toThrow(
      'Se requiere al menos un item'
    );
  });

  it('should throw when items is empty array', () => {
    expect(() =>
      validateCreateOrderRequest({ ...validRequest, items: [] })
    ).toThrow('Se requiere al menos un item');
  });

  it('should throw when item quantity is zero', () => {
    expect(() =>
      validateCreateOrderRequest({
        ...validRequest,
        items: [{ description: 'X', quantity: 0, unitPrice: 5 }],
      })
    ).toThrow('La cantidad debe ser mayor a cero');
  });

  it('should throw when item quantity is negative', () => {
    expect(() =>
      validateCreateOrderRequest({
        ...validRequest,
        items: [{ description: 'X', quantity: -1, unitPrice: 5 }],
      })
    ).toThrow('La cantidad debe ser mayor a cero');
  });

  it('should throw when item unitPrice is negative', () => {
    expect(() =>
      validateCreateOrderRequest({
        ...validRequest,
        items: [{ description: 'X', quantity: 1, unitPrice: -0.01 }],
      })
    ).toThrow('El precio debe ser mayor o igual a cero');
  });

  it('should accept item with unitPrice of zero', () => {
    const result = validateCreateOrderRequest({
      ...validRequest,
      items: [{ description: 'Promo gratis', quantity: 1, unitPrice: 0 }],
    });

    expect(result.items[0].unitPrice).toBe(0);
  });

  it('should validate all items in the array', () => {
    expect(() =>
      validateCreateOrderRequest({
        ...validRequest,
        items: [
          { description: 'OK', quantity: 1, unitPrice: 10 },
          { description: 'Bad', quantity: -1, unitPrice: 5 },
        ],
      })
    ).toThrow('La cantidad debe ser mayor a cero');
  });
});
