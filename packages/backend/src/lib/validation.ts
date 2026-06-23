import { OrderStatus } from '../types/order';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/** Valid ULID characters: Crockford Base32 alphabet */
const CROCKFORD_BASE32_REGEX = /^[0-9A-HJKMNP-TV-Z]{26}$/i;

/** Valid state transition map: current → next allowed */
const VALID_TRANSITIONS: Record<string, OrderStatus> = {
  pendiente: 'confirmado',
  confirmado: 'en_camino',
  en_camino: 'entregado',
};

/**
 * Validates input for creating a new order.
 * Checks customerName, deliveryAddress, and items array with all sub-fields.
 */
export function validateCreateOrderInput(input: unknown): ValidationResult {
  const errors: string[] = [];

  if (input === null || input === undefined || typeof input !== 'object') {
    return { valid: false, errors: ['El cuerpo de la solicitud debe ser un objeto válido'] };
  }

  const data = input as Record<string, unknown>;

  // Validate customerName
  if (data.customerName === undefined || data.customerName === null) {
    errors.push('customerName es requerido');
  } else if (typeof data.customerName !== 'string') {
    errors.push('customerName debe ser un string');
  } else if (data.customerName.length === 0) {
    errors.push('customerName no puede estar vacío');
  } else if (data.customerName.trim().length === 0) {
    errors.push('customerName no puede contener solo espacios en blanco');
  } else if (data.customerName.length > 200) {
    errors.push('customerName no puede exceder 200 caracteres');
  }

  // Validate deliveryAddress
  if (data.deliveryAddress === undefined || data.deliveryAddress === null) {
    errors.push('deliveryAddress es requerido');
  } else if (typeof data.deliveryAddress !== 'string') {
    errors.push('deliveryAddress debe ser un string');
  } else if (data.deliveryAddress.length === 0) {
    errors.push('deliveryAddress no puede estar vacío');
  } else if (data.deliveryAddress.trim().length === 0) {
    errors.push('deliveryAddress no puede contener solo espacios en blanco');
  } else if (data.deliveryAddress.length > 500) {
    errors.push('deliveryAddress no puede exceder 500 caracteres');
  }

  // Validate items
  if (data.items === undefined || data.items === null) {
    errors.push('items es requerido');
  } else if (!Array.isArray(data.items)) {
    errors.push('items debe ser un array');
  } else if (data.items.length === 0) {
    errors.push('items debe contener al menos 1 elemento');
  } else if (data.items.length > 100) {
    errors.push('items no puede contener más de 100 elementos');
  } else {
    data.items.forEach((item: unknown, index: number) => {
      if (item === null || item === undefined || typeof item !== 'object') {
        errors.push(`items[${index}] debe ser un objeto válido`);
        return;
      }

      const itemData = item as Record<string, unknown>;

      // Validate productName
      if (itemData.productName === undefined || itemData.productName === null) {
        errors.push(`items[${index}].productName es requerido`);
      } else if (typeof itemData.productName !== 'string') {
        errors.push(`items[${index}].productName debe ser un string`);
      } else if (itemData.productName.length === 0) {
        errors.push(`items[${index}].productName no puede estar vacío`);
      } else if (itemData.productName.trim().length === 0) {
        errors.push(`items[${index}].productName no puede contener solo espacios en blanco`);
      } else if (itemData.productName.length > 200) {
        errors.push(`items[${index}].productName no puede exceder 200 caracteres`);
      }

      // Validate quantity
      if (itemData.quantity === undefined || itemData.quantity === null) {
        errors.push(`items[${index}].quantity es requerido`);
      } else if (typeof itemData.quantity !== 'number') {
        errors.push(`items[${index}].quantity debe ser un número`);
      } else if (!Number.isInteger(itemData.quantity)) {
        errors.push(`items[${index}].quantity debe ser un entero`);
      } else if (itemData.quantity < 1 || itemData.quantity > 10000) {
        errors.push(`items[${index}].quantity debe estar entre 1 y 10000`);
      }

      // Validate unitPrice
      if (itemData.unitPrice === undefined || itemData.unitPrice === null) {
        errors.push(`items[${index}].unitPrice es requerido`);
      } else if (typeof itemData.unitPrice !== 'number') {
        errors.push(`items[${index}].unitPrice debe ser un número`);
      } else if (Number.isNaN(itemData.unitPrice)) {
        errors.push(`items[${index}].unitPrice debe ser un número válido`);
      } else if (itemData.unitPrice < 0 || itemData.unitPrice > 999999.99) {
        errors.push(`items[${index}].unitPrice debe estar entre 0.00 y 999999.99`);
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates an order ID format.
 * A valid order ID is a ULID: 26 alphanumeric characters in Crockford Base32.
 */
export function validateOrderId(id: string): ValidationResult {
  const errors: string[] = [];

  if (!id || typeof id !== 'string') {
    errors.push('El ID del pedido es requerido');
  } else if (id.trim().length === 0) {
    errors.push('El ID del pedido no puede estar vacío');
  } else if (id.length !== 26) {
    errors.push('El ID del pedido debe tener 26 caracteres');
  } else if (!CROCKFORD_BASE32_REGEX.test(id)) {
    errors.push('El ID del pedido debe ser un ULID válido (Crockford Base32)');
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validates a state transition for an order.
 * Only the immediate next state in the sequence is valid:
 * pendiente → confirmado → en_camino → entregado
 */
export function validateStatusTransition(
  currentStatus: OrderStatus,
  targetStatus: OrderStatus
): ValidationResult {
  const errors: string[] = [];

  const validStatuses: OrderStatus[] = ['pendiente', 'confirmado', 'en_camino', 'entregado'];

  if (!validStatuses.includes(currentStatus)) {
    errors.push(`Estado actual inválido: ${currentStatus}`);
    return { valid: false, errors };
  }

  if (!validStatuses.includes(targetStatus)) {
    errors.push(`Estado objetivo inválido: ${targetStatus}`);
    return { valid: false, errors };
  }

  const expectedNext = VALID_TRANSITIONS[currentStatus];

  if (!expectedNext) {
    errors.push(`No hay transición válida desde el estado: ${currentStatus}`);
  } else if (targetStatus !== expectedNext) {
    errors.push(
      `Transición inválida: ${currentStatus} → ${targetStatus}. Estado siguiente válido: ${expectedNext}`
    );
  }

  return { valid: errors.length === 0, errors };
}
