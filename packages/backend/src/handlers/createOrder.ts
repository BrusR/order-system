import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { ulid } from 'ulid';
import { validateCreateOrderInput } from '../lib/validation';
import { calculateOrderTotal } from '../lib/calculator';
import { successResponse, errorResponse } from '../lib/response';
import { ValidationError } from '../lib/errors';
import type { Order, OrderRecord, CreateOrderRequest } from '../types/order';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME!;

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    // 1. Parse request body
    let body: unknown;
    try {
      body = JSON.parse(event.body || '');
    } catch {
      return errorResponse('El cuerpo de la solicitud no es JSON válido', 400);
    }

    // 2. Validate input
    const validation = validateCreateOrderInput(body);
    if (!validation.valid) {
      throw new ValidationError(validation.errors);
    }

    const input = body as CreateOrderRequest;

    // 3. Generate unique ID (ULID)
    const id = ulid();

    // 4. Calculate total
    const total = calculateOrderTotal(input.items);

    // 5. Build order
    const createdAt = new Date().toISOString();
    const date = createdAt.substring(0, 10); // YYYY-MM-DD

    const order: Order = {
      id,
      customerName: input.customerName,
      deliveryAddress: input.deliveryAddress,
      items: input.items,
      status: 'pendiente',
      total,
      createdAt,
    };

    // 6. Build DynamoDB record
    const record: OrderRecord = {
      PK: `ORDER#${id}`,
      SK: 'METADATA',
      GSI1PK: 'ALL_ORDERS',
      GSI1SK: `${createdAt}#${id}`,
      GSI2PK: `DATE#${date}`,
      GSI2SK: `ORDER#${id}`,
      ...order,
    };

    // 7. Store in DynamoDB
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: record,
      })
    );

    // 8. Return created order
    return successResponse(order, 201);
  } catch (error) {
    if (error instanceof ValidationError) {
      return errorResponse(error.message, 400);
    }

    console.error('Unexpected error:', error);
    return errorResponse('Error interno del servidor', 500);
  }
};
