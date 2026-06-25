import { CreateOrderRequest } from '../types';
import { ValidationError } from './errors';

export function validateCreateOrderRequest(body: unknown): CreateOrderRequest {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('El cuerpo de la solicitud es inválido');
  }

  const { customerName, deliveryAddress, items } = body as Record<string, unknown>;

  if (
    typeof customerName !== 'string' ||
    customerName.trim().length === 0
  ) {
    throw new ValidationError('El campo nombre del cliente es obligatorio');
  }

  if (
    typeof deliveryAddress !== 'string' ||
    deliveryAddress.trim().length === 0
  ) {
    throw new ValidationError('El campo dirección de entrega es obligatorio');
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError('Se requiere al menos un item');
  }

  for (const item of items) {
    if (!item || typeof item !== 'object') {
      throw new ValidationError('Cada item debe ser un objeto válido');
    }

    const { quantity, unitPrice } = item as Record<string, unknown>;

    if (typeof quantity !== 'number' || quantity <= 0) {
      throw new ValidationError('La cantidad debe ser mayor a cero');
    }

    if (typeof unitPrice !== 'number' || unitPrice < 0) {
      throw new ValidationError('El precio debe ser mayor o igual a cero');
    }
  }

  return {
    customerName: (customerName as string).trim(),
    deliveryAddress: (deliveryAddress as string).trim(),
    items: (items as Array<Record<string, unknown>>).map((item) => ({
      description: typeof item.description === 'string' ? item.description : '',
      quantity: item.quantity as number,
      unitPrice: item.unitPrice as number,
    })),
  };
}
