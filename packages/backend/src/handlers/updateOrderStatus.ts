import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { successResponse, errorResponse } from '../lib/response';
import { validateOrderId, validateStatusTransition } from '../lib/validation';
import { NotFoundError, InvalidTransitionError, ValidationError } from '../lib/errors';
import { OrderStatus, UpdateStatusRequest } from '../types/order';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME || 'OrdersTable';

const VALID_STATUSES: OrderStatus[] = ['pendiente', 'confirmado', 'en_camino', 'entregado'];

/** Valid state transition map: current → next allowed */
const VALID_TRANSITIONS: Record<string, OrderStatus> = {
  pendiente: 'confirmado',
  confirmado: 'en_camino',
  en_camino: 'entregado',
};

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    // 1. Extract order ID from path parameters
    const orderId = event.pathParameters?.id;

    if (!orderId) {
      return errorResponse('El ID del pedido es requerido', 400);
    }

    // 2. Validate order ID format
    const idValidation = validateOrderId(orderId);
    if (!idValidation.valid) {
      throw new ValidationError(idValidation.errors);
    }

    // 3. Parse body to get target status
    if (!event.body) {
      return errorResponse('El cuerpo de la solicitud es requerido', 400);
    }

    let body: UpdateStatusRequest;
    try {
      body = JSON.parse(event.body);
    } catch {
      return errorResponse('El cuerpo de la solicitud debe ser un JSON válido', 400);
    }

    const targetStatus = body.status;

    if (!targetStatus || !VALID_STATUSES.includes(targetStatus)) {
      return errorResponse(
        `Estado inválido. Estados válidos: ${VALID_STATUSES.join(', ')}`,
        400
      );
    }

    // 4. Fetch current order from DynamoDB
    const getResult = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `ORDER#${orderId}`,
          SK: 'METADATA',
        },
      })
    );

    if (!getResult.Item) {
      throw new NotFoundError(orderId);
    }

    const currentStatus = getResult.Item.status as OrderStatus;

    // 5. Validate state transition
    const transitionValidation = validateStatusTransition(currentStatus, targetStatus);
    if (!transitionValidation.valid) {
      const expectedNext = VALID_TRANSITIONS[currentStatus];
      throw new InvalidTransitionError(
        currentStatus,
        targetStatus,
        expectedNext || 'ninguno (estado final)'
      );
    }

    // 6. Update status in DynamoDB with condition expression
    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `ORDER#${orderId}`,
          SK: 'METADATA',
        },
        UpdateExpression: 'SET #status = :newStatus',
        ConditionExpression: 'attribute_exists(PK)',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':newStatus': targetStatus,
        },
      })
    );

    // 7. Return updated order info
    return successResponse({ id: orderId, status: targetStatus });
  } catch (error) {
    if (error instanceof ValidationError) {
      return errorResponse(error.message, 400);
    }
    if (error instanceof NotFoundError) {
      return errorResponse(error.message, 404);
    }
    if (error instanceof InvalidTransitionError) {
      return errorResponse(error.message, 400);
    }
    console.error('Unexpected error:', error);
    return errorResponse('Error interno del servidor', 500);
  }
};
