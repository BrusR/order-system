import { APIGatewayProxyEventV2 } from 'aws-lambda';
import { validateCreateOrderRequest } from '../lib/validation';
import { calculateTotal } from '../lib/calculateTotal';
import { putItem } from '../lib/dynamodb';
import { successResponse, errorResponse } from '../lib/response';
import { ValidationError, ServiceUnavailableError } from '../lib/errors';
import { Order } from '../types';

export const handler = async (event: APIGatewayProxyEventV2) => {
  try {
    const body = event.body ? JSON.parse(event.body) : null;
    const request = validateCreateOrderRequest(body);

    const id = crypto.randomUUID();
    const now = new Date();
    const createdAt = now.toISOString();
    const updatedAt = createdAt;
    const createdDate = now.toISOString().slice(0, 10);

    const total = calculateTotal(request.items);

    const order: Order = {
      id,
      customerName: request.customerName,
      deliveryAddress: request.deliveryAddress,
      items: request.items,
      status: 'pendiente',
      total,
      createdAt,
      updatedAt,
      createdDate,
    };

    await putItem({
      PK: `ORDER#${id}`,
      SK: 'METADATA',
      ...order,
    });

    return successResponse(201, order);
  } catch (error) {
    if (error instanceof ValidationError) {
      return errorResponse(400, error.message);
    }
    if (error instanceof ServiceUnavailableError) {
      return errorResponse(503, error.message);
    }
    console.error('Unexpected error:', error);
    return errorResponse(500, 'Error interno del servidor');
  }
};
