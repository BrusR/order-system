import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { ulid } from 'ulid';
import { validateCreateOrderInput } from '../lib/validation';
import { calculateOrderTotal } from '../lib/calculator';
import { successResponse, errorResponse } from '../lib/response';
import { ValidationError } from '../lib/errors';
import type { OrderRecord } from '../types/order';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME!;

export const handler = async (
  event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    // 1. Parse request body
    let body: unknown;
    try {
      body = JSON.parse(event.body || '');
    } catch {
      return errorResponse('El cuerpo de la solicitud debe ser un JSON válido', 400);
    }

    // 2. Validate input
    const validation = validateCreateOrderInput(body);
    if (!validation.valid) {
      throw new ValidationError(validation.errors);
    }

    const { customerName, deliveryAddress, items } = body as {
      customerName: string;
      deliveryAddress: string;
      items: Array<{ productName: string; quantity: number; unitPrice: number }>;
    };

    // 3. Generate unique ID
    const id = ulid();

    // 4. Calculate total
    const total = calculateOrderTotal(items);

    const estimatedDelivery = new Date(Date.now() + 45 * 60000).toISOString(); // 45 min

    // 5. Build timestamps and keys
    const createdAt = new Date().toISOString();
    const dateKey = createdAt.split('T')[0]; // YYYY-MM-DD

    // 6. Build DynamoDB record
    const record: OrderRecord = {
      PK: `ORDER#${id}`,
      SK: 'METADATA',
      GSI1PK: 'ALL_ORDERS',
      GSI1SK: `${createdAt}#${id}`,
      GSI2PK: `DATE#${dateKey}`,
      GSI2SK: `ORDER#${id}`,
      id,
      customerName,
      deliveryAddress,
      items,
      status: 'pendiente',
      total,
      createdAt,
      estimatedDelivery: estimatedDelivery,
    };

    // 7. Store in DynamoDB
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: record,
      })
    );

    // 8. Return created order
    return successResponse(
      {
        id,
        customerName,
        deliveryAddress,
        items,
        status: 'pendiente',
        total,
        createdAt,
      },
      201
    );
  } catch (error) {
    if (error instanceof ValidationError) {
      return errorResponse(error.message, 400);
    }

    console.error('Unexpected error:', error);
    return errorResponse('Error interno del servidor', 500);
  }
};
