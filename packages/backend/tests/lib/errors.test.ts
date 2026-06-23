import { ValidationError, NotFoundError, InvalidTransitionError } from '../../src/lib/errors';

describe('ValidationError', () => {
  it('should include field names in the message', () => {
    const error = new ValidationError(['customerName', 'deliveryAddress']);
    expect(error.message).toBe('Campos inválidos: customerName, deliveryAddress');
  });

  it('should expose the fields array', () => {
    const fields = ['items', 'customerName'];
    const error = new ValidationError(fields);
    expect(error.fields).toEqual(fields);
  });

  it('should have the correct name', () => {
    const error = new ValidationError(['quantity']);
    expect(error.name).toBe('ValidationError');
  });

  it('should be an instance of Error', () => {
    const error = new ValidationError(['unitPrice']);
    expect(error).toBeInstanceOf(Error);
  });

  it('should handle a single field', () => {
    const error = new ValidationError(['customerName']);
    expect(error.message).toBe('Campos inválidos: customerName');
  });

  it('should produce messages under 255 characters for reasonable field lists', () => {
    const error = new ValidationError(['customerName', 'deliveryAddress', 'items']);
    expect(error.message.length).toBeLessThanOrEqual(255);
  });

  it('should not contain internal service names', () => {
    const error = new ValidationError(['customerName']);
    expect(error.message).not.toMatch(/DynamoDB|Lambda|API Gateway|AWS/i);
  });
});

describe('NotFoundError', () => {
  it('should include the resource ID in the message', () => {
    const error = new NotFoundError('01HXK3ABCDEF');
    expect(error.message).toBe('Pedido 01HXK3ABCDEF no encontrado');
  });

  it('should have the correct name', () => {
    const error = new NotFoundError('abc123');
    expect(error.name).toBe('NotFoundError');
  });

  it('should be an instance of Error', () => {
    const error = new NotFoundError('xyz');
    expect(error).toBeInstanceOf(Error);
  });

  it('should produce messages under 255 characters', () => {
    const error = new NotFoundError('01HXK3ABCDEFGHIJKLMNOPQRS');
    expect(error.message.length).toBeLessThanOrEqual(255);
  });

  it('should not contain internal service names', () => {
    const error = new NotFoundError('some-id');
    expect(error.message).not.toMatch(/DynamoDB|Lambda|API Gateway|AWS/i);
  });
});

describe('InvalidTransitionError', () => {
  it('should include current, target, and expected status in the message', () => {
    const error = new InvalidTransitionError('pendiente', 'entregado', 'confirmado');
    expect(error.message).toBe(
      'Transición inválida: pendiente → entregado. Estado siguiente válido: confirmado'
    );
  });

  it('should have the correct name', () => {
    const error = new InvalidTransitionError('confirmado', 'pendiente', 'en_camino');
    expect(error.name).toBe('InvalidTransitionError');
  });

  it('should be an instance of Error', () => {
    const error = new InvalidTransitionError('en_camino', 'pendiente', 'entregado');
    expect(error).toBeInstanceOf(Error);
  });

  it('should produce messages under 255 characters', () => {
    const error = new InvalidTransitionError('pendiente', 'entregado', 'confirmado');
    expect(error.message.length).toBeLessThanOrEqual(255);
  });

  it('should not contain internal service names', () => {
    const error = new InvalidTransitionError('pendiente', 'en_camino', 'confirmado');
    expect(error.message).not.toMatch(/DynamoDB|Lambda|API Gateway|AWS/i);
  });
});
