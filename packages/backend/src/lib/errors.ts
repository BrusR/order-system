/**
 * Custom error classes for the order management system.
 * Error messages are descriptive without exposing internal service names.
 */

export class ValidationError extends Error {
  public readonly fields: string[];

  constructor(fields: string[]) {
    super(`Campos inválidos: ${fields.join(', ')}`);
    this.name = 'ValidationError';
    this.fields = fields;
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

export class NotFoundError extends Error {
  constructor(resourceId: string) {
    super(`Pedido ${resourceId} no encontrado`);
    this.name = 'NotFoundError';
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

export class InvalidTransitionError extends Error {
  constructor(currentStatus: string, targetStatus: string, expectedStatus: string) {
    super(`Transición inválida: ${currentStatus} → ${targetStatus}. Estado siguiente válido: ${expectedStatus}`);
    this.name = 'InvalidTransitionError';
    Object.setPrototypeOf(this, InvalidTransitionError.prototype);
  }
}
