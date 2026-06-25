import { APIGatewayProxyEventV2 } from 'aws-lambda';
import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME, getItem } from '../lib/dynamodb';
import { successResponse, errorResponse } from '../lib/response';
import {
  NotFoundError,
  StateTransitionError,
  ValidationError,
  ServiceUnavailableError,
} from '../lib/errors';
import { getNextStatus } from '../lib/orderStateMachine';
import { OrderStatus } from '../types';

export const handler = async (event: APIGatewayProxyEventV2) => {
  try {
    const id = event.pathParameters?.orderId;

    if (!id) {
      throw new ValidationError('El ID del pedido es requerido');
    }

    const item = await getItem(`ORDER#${id}`, 'METADATA');

    if (!item) {
      throw new NotFoundError('El pedido no fue encontrado');
    }

    const currentStatus = item.status as OrderStatus;
    const newStatus = getNextStatus(currentStatus);

    if (newStatus === null) {
      throw new StateTransitionError('El pedido ya alcanzó su estado final');
    }

    const updatedAt = new Date().toISOString();

    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { PK: `ORDER#${id}`, SK: 'METADATA' },
        UpdateExpression: 'SET #status = :status, #updatedAt = :updatedAt',
        ExpressionAttributeNames: {
          '#status': 'status',
          '#updatedAt': 'updatedAt',
        },
        ExpressionAttributeValues: {
          ':status': newStatus,
          ':updatedAt': updatedAt,
        },
      })
    );

    return successResponse(200, { id, status: newStatus, updatedAt });
  } catch (error) {
    if (error instanceof ValidationError) {
      return errorResponse(400, error.message);
    }
    if (error instanceof NotFoundError) {
      return errorResponse(404, error.message);
    }
    if (error instanceof StateTransitionError) {
      return errorResponse(409, error.message);
    }
    if (error instanceof ServiceUnavailableError) {
      return errorResponse(503, error.message);
    }
    console.error('Unexpected error:', error);
    return errorResponse(500, 'Error interno del servidor');
  }
};
