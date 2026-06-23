import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { successResponse, errorResponse } from '../lib/response';
import { validateOrderId } from '../lib/validation';
import { NotFoundError, ValidationError } from '../lib/errors';
import { Order, OrderRecord } from '../types/order';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME || 'OrdersTable';

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    // 1. Extract order ID from path parameters
    const id = event.pathParameters?.id;

    if (!id) {
      throw new ValidationError(['El ID del pedido es requerido']);
    }

    // 2. Validate ID format
    const validation = validateOrderId(id);
    if (!validation.valid) {
      throw new ValidationError(validation.errors);
    }

    // 3. Fetch from DynamoDB
    const result = await docClient.send(
      new GetCommand({
        TableName: TABLE_NAME,
        Key: {
          PK: `ORDER#${id}`,
          SK: 'METADATA',
        },
      })
    );

    // 4. If not found, throw NotFoundError
    if (!result.Item) {
      throw new NotFoundError(id);
    }

    // 5. Map DynamoDB record to Order
    const record = result.Item as OrderRecord;
    const order: Order = {
      id: record.id,
      customerName: record.customerName,
      deliveryAddress: record.deliveryAddress,
      items: record.items,
      status: record.status,
      total: record.total,
      createdAt: record.createdAt,
    };

    // 6. Return success response
    return successResponse(order);
  } catch (error) {
    if (error instanceof ValidationError) {
      return errorResponse(error.message, 400);
    }
    if (error instanceof NotFoundError) {
      return errorResponse(error.message, 404);
    }
    console.error('Unexpected error:', error);
    return errorResponse('Error interno del servidor', 500);
  }
};
