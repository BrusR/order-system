import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import { validateOrderId } from '../lib/validation';
import { successResponse, errorResponse } from '../lib/response';
import { NotFoundError } from '../lib/errors';
import type { Order, OrderRecord } from '../types/order';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME!;

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    // 1. Extract order ID from path parameters
    const id = event.pathParameters?.id;

    if (!id) {
      return errorResponse('El identificador del pedido es requerido', 400);
    }

    // 2. Validate ID format
    const validation = validateOrderId(id);
    if (!validation.valid) {
      return errorResponse(validation.errors[0], 400);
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

    // 4. Return 404 if not found
    if (!result.Item) {
      throw new NotFoundError(id);
    }

    // 5. Map DynamoDB record to Order type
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

    // 6. Return full order
    return successResponse(order);
  } catch (error) {
    if (error instanceof NotFoundError) {
      return errorResponse(error.message, 404);
    }

    console.error('Unexpected error:', error);
    return errorResponse('Error interno del servidor', 500);
  }
};
