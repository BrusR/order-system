import { handler } from '../../src/handlers/getOrder';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';

const ddbMock = mockClient(DynamoDBDocumentClient);

beforeEach(() => {
  ddbMock.reset();
  process.env.TABLE_NAME = 'OrdersTable';
});

function makeEvent(id?: string): APIGatewayProxyEventV2 {
  return {
    requestContext: {} as any,
    headers: {},
    isBase64Encoded: false,
    rawPath: `/orders/${id ?? ''}`,
    rawQueryString: '',
    routeKey: 'GET /orders/{id}',
    version: '2.0',
    pathParameters: id !== undefined ? { id } : undefined,
  } as unknown as APIGatewayProxyEventV2;
}

const VALID_ULID = '01ARZ3NDEKTSV4RRFFQ69G5FAV';

const mockOrderRecord = {
  PK: `ORDER#${VALID_ULID}`,
  SK: 'METADATA',
  GSI1PK: 'ALL_ORDERS',
  GSI1SK: `2024-06-15T10:00:00.000Z#${VALID_ULID}`,
  GSI2PK: 'DATE#2024-06-15',
  GSI2SK: `ORDER#${VALID_ULID}`,
  id: VALID_ULID,
  customerName: 'Maria Garcia',
  deliveryAddress: 'Calle Falsa 123, Ciudad',
  items: [
    { productName: 'Pizza Margherita', quantity: 2, unitPrice: 15.50 },
    { productName: 'Coca Cola 500ml', quantity: 3, unitPrice: 3.00 },
  ],
  status: 'pendiente' as const,
  total: 40.00,
  createdAt: '2024-06-15T10:00:00.000Z',
};

describe('getOrder handler', () => {
  it('returns 200 with full order for existing order', async () => {
    ddbMock.on(GetCommand).resolves({ Item: mockOrderRecord });

    const result = await handler(makeEvent(VALID_ULID)) as APIGatewayProxyStructuredResultV2;
    const body = JSON.parse(result.body as string);

    expect(result.statusCode).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      id: VALID_ULID,
      customerName: 'Maria Garcia',
      deliveryAddress: 'Calle Falsa 123, Ciudad',
      items: [
        { productName: 'Pizza Margherita', quantity: 2, unitPrice: 15.50 },
        { productName: 'Coca Cola 500ml', quantity: 3, unitPrice: 3.00 },
      ],
      status: 'pendiente',
      total: 40.00,
      createdAt: '2024-06-15T10:00:00.000Z',
    });
  });

  it('returns 404 when order is not found', async () => {
    ddbMock.on(GetCommand).resolves({ Item: undefined });

    const result = await handler(makeEvent(VALID_ULID)) as APIGatewayProxyStructuredResultV2;
    const body = JSON.parse(result.body as string);

    expect(result.statusCode).toBe(404);
    expect(body.success).toBe(false);
    expect(body.error).toContain('no encontrado');
  });

  it('returns 400 for invalid ID format (not ULID)', async () => {
    const result = await handler(makeEvent('invalid-id-format')) as APIGatewayProxyStructuredResultV2;
    const body = JSON.parse(result.body as string);

    expect(result.statusCode).toBe(400);
    expect(body.success).toBe(false);
    expect(body.error).toContain('formato inválido');
  });

  it('returns 400 when ID is missing from path parameters', async () => {
    const event = {
      requestContext: {} as any,
      headers: {},
      isBase64Encoded: false,
      rawPath: '/orders/',
      rawQueryString: '',
      routeKey: 'GET /orders/{id}',
      version: '2.0',
      pathParameters: undefined,
    } as unknown as APIGatewayProxyEventV2;

    const result = await handler(event) as APIGatewayProxyStructuredResultV2;
    const body = JSON.parse(result.body as string);

    expect(result.statusCode).toBe(400);
    expect(body.success).toBe(false);
    expect(body.error).toBeDefined();
  });

  it('fetches from DynamoDB with correct key structure', async () => {
    ddbMock.on(GetCommand).resolves({ Item: mockOrderRecord });

    await handler(makeEvent(VALID_ULID));

    const calls = ddbMock.commandCalls(GetCommand);
    expect(calls).toHaveLength(1);
    const input = calls[0].args[0].input;
    expect(input.Key).toEqual({
      PK: `ORDER#${VALID_ULID}`,
      SK: 'METADATA',
    });
  });

  it('returns only Order fields, excluding DynamoDB internal attributes', async () => {
    ddbMock.on(GetCommand).resolves({ Item: mockOrderRecord });

    const result = await handler(makeEvent(VALID_ULID)) as APIGatewayProxyStructuredResultV2;
    const body = JSON.parse(result.body as string);

    expect(body.data).not.toHaveProperty('PK');
    expect(body.data).not.toHaveProperty('SK');
    expect(body.data).not.toHaveProperty('GSI1PK');
    expect(body.data).not.toHaveProperty('GSI1SK');
    expect(body.data).not.toHaveProperty('GSI2PK');
    expect(body.data).not.toHaveProperty('GSI2SK');
  });
});
