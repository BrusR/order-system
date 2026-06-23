export class ValidationError extends Error {
  public fields: string[];

  constructor(fields: string[]) {
    super(`Campos inválidos: ${fields.join(', ')}`);
    this.name = 'ValidationError';
    this.fields = fields;
  }
}

export class NotFoundError extends Error {
  constructor(resourceId: string) {
    super(`Pedido ${resourceId} no encontrado`);
    this.name = 'NotFoundError';
  }
}

export class InvalidTransitionError extends Error {
  constructor(currentStatus: string, targetStatus: string, expectedStatus: string) {
    super(
      `Transición inválida: ${currentStatus} → ${targetStatus}. Estado siguiente válido: ${expectedStatus}`
    );
    this.name = 'InvalidTransitionError';
  }
}
