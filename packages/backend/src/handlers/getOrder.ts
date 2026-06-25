import { APIGatewayProxyEventV2 } from 'aws-lambda';
import { getItem } from '../lib/dynamodb';
import { calculateTotal } from '../lib/calculateTotal';
import { successResponse, errorResponse, ApiResponse } from '../lib/response';
import { ValidationError, NotFoundError } from '../lib/errors';
import { OrderItem } from '../types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<ApiResponse> => {
  try {
    const id = event.pathParameters?.orderId;

    if (!id || !UUID_REGEX.test(id)) {
      throw new ValidationError('El identificador proporcionado no es válido');
    }

    const item = await getItem(`ORDER#${id}`, 'METADATA');

    if (!item) {
      throw new NotFoundError('El pedido no fue encontrado');
    }

    const items = item.items as OrderItem[];
    const total = calculateTotal(items);

    const orderDetail = {
      id: item.id as string,
      customerName: item.customerName as string,
      deliveryAddress: item.deliveryAddress as string,
      items,
      status: item.status as string,
      total,
      createdAt: item.createdAt as string,
      updatedAt: item.updatedAt as string,
    };

    return successResponse(200, orderDetail);
  } catch (error) {
    if (error instanceof ValidationError) {
      return errorResponse(400, error.message);
    }
    if (error instanceof NotFoundError) {
      return errorResponse(404, error.message);
    }
    console.error('Unexpected error:', error);
    return errorResponse(500, 'Error interno del servidor');
  }
};
