import { ValidationError, NotFoundError, InvalidTransitionError } from '../../src/lib/errors';

describe('ValidationError', () => {
  it('should include field names in the message', () => {
    const error = new ValidationError(['customerName', 'deliveryAddress']);
    expect(error.message).toBe('Campos inválidos: customerName, deliveryAddress');
  });

  it('should store fields array', () => {
    const fields = ['items', 'quantity'];
    const error = new ValidationError(fields);
    expect(error.fields).toEqual(fields);
  });

  it('should have correct name property', () => {
    const error = new ValidationError(['field']);
    expect(error.name).toBe('ValidationError');
  });

  it('should be an instance of Error', () => {
    const error = new ValidationError(['field']);
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(ValidationError);
  });

  it('should not include internal service names in message', () => {
    const error = new ValidationError(['customerName']);
    expect(error.message).not.toMatch(/DynamoDB|Lambda|AWS|Gateway/i);
  });
});

describe('NotFoundError', () => {
  it('should include resource ID in the message', () => {
    const error = new NotFoundError('01HXYZ123456');
    expect(error.message).toBe('Pedido 01HXYZ123456 no encontrado');
  });

  it('should have correct name property', () => {
    const error = new NotFoundError('abc');
    expect(error.name).toBe('NotFoundError');
  });

  it('should be an instance of Error', () => {
    const error = new NotFoundError('id-123');
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(NotFoundError);
  });

  it('should not include internal service names in message', () => {
    const error = new NotFoundError('some-id');
    expect(error.message).not.toMatch(/DynamoDB|Lambda|AWS|Gateway/i);
  });
});

describe('InvalidTransitionError', () => {
  it('should include current, target, and expected status in message', () => {
    const error = new InvalidTransitionError('pendiente', 'entregado', 'confirmado');
    expect(error.message).toBe(
      'Transición inválida: pendiente → entregado. Estado siguiente válido: confirmado'
    );
  });

  it('should have correct name property', () => {
    const error = new InvalidTransitionError('pendiente', 'en_camino', 'confirmado');
    expect(error.name).toBe('InvalidTransitionError');
  });

  it('should be an instance of Error', () => {
    const error = new InvalidTransitionError('confirmado', 'entregado', 'en_camino');
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(InvalidTransitionError);
  });

  it('should not include internal service names in message', () => {
    const error = new InvalidTransitionError('pendiente', 'entregado', 'confirmado');
    expect(error.message).not.toMatch(/DynamoDB|Lambda|AWS|Gateway/i);
  });
});
