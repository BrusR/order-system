import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { validateOrderId, validateStatusTransition } from '../lib/validation';
import { successResponse, errorResponse } from '../lib/response';
import { NotFoundError, InvalidTransitionError, ValidationError } from '../lib/errors';
import type { OrderStatus, UpdateStatusRequest, OrderRecord } from '../types/order';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const VALID_STATUSES: OrderStatus[] = ['pendiente', 'confirmado', 'en_camino', 'entregado'];

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const TABLE_NAME = process.env.TABLE_NAME!;

  try {
    // 1. Extract order ID from path parameters
    const id = event.pathParameters?.id;

    if (!id) {
      return errorResponse('El identificador del pedido es requerido', 400);
    }

    // 2. Validate ID format
    const idValidation = validateOrderId(id);
    if (!idValidation.valid) {
      throw new ValidationError(idValidation.errors);
    }

    // 3. Parse body to get target status
    let body: unknown;
    try {
      body = JSON.parse(event.body || '');
    } catch {
      return errorResponse('El cuerpo de la solicitud no es JSON válido', 400);
    }

    const { status: targetStatus } = body as UpdateStatusRequest;

    // 4. Validate target status is a valid OrderStatus value
    if (!targetStatus || !VALID_STATUSES.includes(targetStatus)) {
      return errorResponse(
        `Estado inválido. Estados permitidos: ${VALID_STATUSES.join(', ')}`,
        400
      );
    }

    // 5. Fetch current order from DynamoDB
    const getResult = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `ORDER#${id}`,
          SK: 'METADATA',
        },
      })
    );

    if (!getResult.Item) {
      throw new NotFoundError(id);
    }

    const currentOrder = getResult.Item as OrderRecord;
    const currentStatus = currentOrder.status;

    // 6. Validate state transition
    const transitionValidation = validateStatusTransition(currentStatus, targetStatus);
    if (!transitionValidation.valid) {
      throw new InvalidTransitionError(
        currentStatus,
        targetStatus,
        getExpectedNextStatus(currentStatus)
      );
    }

    // 7. Update status in DynamoDB with condition expression
    await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `ORDER#${id}`,
          SK: 'METADATA',
        },
        UpdateExpression: 'SET #status = :newStatus',
        ConditionExpression: '#status = :currentStatus',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':newStatus': targetStatus,
          ':currentStatus': currentStatus,
        },
      })
    );

    // 8. Return updated order info
    return successResponse({ id, status: targetStatus });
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

/**
 * Returns the expected next status for a given current status.
 * Used to build descriptive error messages.
 */
function getExpectedNextStatus(currentStatus: OrderStatus): string {
  const transitions: Record<OrderStatus, string> = {
    pendiente: 'confirmado',
    confirmado: 'en_camino',
    en_camino: 'entregado',
    entregado: '(ninguno - pedido ya entregado)',
  };
  return transitions[currentStatus];
}
