/**
 * Validation library for the order management system.
 * Provides input validation for order creation, order ID format, and state transitions.
 */

import { OrderStatus } from '../types/order';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/** Valid state transitions: only the immediate next state in the sequence is allowed */
const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus | null> = {
  pendiente: 'confirmado',
  confirmado: 'en_camino',
  en_camino: 'entregado',
  entregado: null,
};

/**
 * Validates input for creating a new order.
 * Checks customerName, deliveryAddress, and items array with all nested fields.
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
    errors.push('customerName debe ser una cadena de texto');
  } else if (data.customerName.length === 0) {
    errors.push('customerName no puede estar vacío');
  } else if (data.customerName.trim().length === 0) {
    errors.push('customerName no puede consistir únicamente en espacios en blanco');
  } else if (data.customerName.length > 200) {
    errors.push('customerName no puede exceder 200 caracteres');
  }

  // Validate deliveryAddress
  if (data.deliveryAddress === undefined || data.deliveryAddress === null) {
    errors.push('deliveryAddress es requerido');
  } else if (typeof data.deliveryAddress !== 'string') {
    errors.push('deliveryAddress debe ser una cadena de texto');
  } else if (data.deliveryAddress.length === 0) {
    errors.push('deliveryAddress no puede estar vacío');
  } else if (data.deliveryAddress.trim().length === 0) {
    errors.push('deliveryAddress no puede consistir únicamente en espacios en blanco');
  } else if (data.deliveryAddress.length > 500) {
    errors.push('deliveryAddress no puede exceder 500 caracteres');
  }

  // Validate items
  if (data.items === undefined || data.items === null) {
    errors.push('items es requerido');
  } else if (!Array.isArray(data.items)) {
    errors.push('items debe ser un arreglo');
  } else if (data.items.length === 0) {
    errors.push('items debe contener al menos un elemento');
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
        errors.push(`items[${index}].productName debe ser una cadena de texto`);
      } else if (itemData.productName.length === 0) {
        errors.push(`items[${index}].productName no puede estar vacío`);
      } else if (itemData.productName.trim().length === 0) {
        errors.push(`items[${index}].productName no puede consistir únicamente en espacios en blanco`);
      } else if (itemData.productName.length > 200) {
        errors.push(`items[${index}].productName no puede exceder 200 caracteres`);
      }

      // Validate quantity
      if (itemData.quantity === undefined || itemData.quantity === null) {
        errors.push(`items[${index}].quantity es requerido`);
      } else if (typeof itemData.quantity !== 'number') {
        errors.push(`items[${index}].quantity debe ser un número`);
      } else if (!Number.isInteger(itemData.quantity)) {
        errors.push(`items[${index}].quantity debe ser un número entero`);
      } else if (itemData.quantity < 1) {
        errors.push(`items[${index}].quantity debe ser al menos 1`);
      } else if (itemData.quantity > 10000) {
        errors.push(`items[${index}].quantity no puede exceder 10000`);
      }

      // Validate unitPrice
      if (itemData.unitPrice === undefined || itemData.unitPrice === null) {
        errors.push(`items[${index}].unitPrice es requerido`);
      } else if (typeof itemData.unitPrice !== 'number') {
        errors.push(`items[${index}].unitPrice debe ser un número`);
      } else if (Number.isNaN(itemData.unitPrice)) {
        errors.push(`items[${index}].unitPrice debe ser un número válido`);
      } else if (itemData.unitPrice < 0) {
        errors.push(`items[${index}].unitPrice debe ser al menos 0.00`);
      } else if (itemData.unitPrice > 999999.99) {
        errors.push(`items[${index}].unitPrice no puede exceder 999999.99`);
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates an order ID format.
 * ULID format: 26 alphanumeric characters (uppercase letters and digits).
 */
export function validateOrderId(id: string): ValidationResult {
  const errors: string[] = [];

  if (!id || typeof id !== 'string') {
    errors.push('El identificador del pedido es requerido');
    return { valid: false, errors };
  }

  if (id.trim().length === 0) {
    errors.push('El identificador del pedido no puede estar vacío');
    return { valid: false, errors };
  }

  // ULID format: 26 alphanumeric characters (0-9, A-Z)
  const ulidRegex = /^[0-9A-Z]{26}$/;
  if (!ulidRegex.test(id)) {
    errors.push('El identificador del pedido tiene formato inválido (se espera ULID de 26 caracteres alfanuméricos)');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates a state transition for an order.
 * Only the linear sequence pendiente→confirmado→en_camino→entregado is valid.
 */
export function validateStatusTransition(
  currentStatus: OrderStatus,
  targetStatus: OrderStatus
): ValidationResult {
  const errors: string[] = [];

  const expectedNext = VALID_TRANSITIONS[currentStatus];

  if (expectedNext === null) {
    errors.push(
      `Transición inválida: ${currentStatus} → ${targetStatus}. El pedido ya fue entregado y no puede cambiar de estado`
    );
  } else if (targetStatus !== expectedNext) {
    errors.push(
      `Transición inválida: ${currentStatus} → ${targetStatus}. Estado siguiente válido: ${expectedNext}`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
