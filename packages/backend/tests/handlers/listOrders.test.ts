import { handler } from '../../src/handlers/listOrders';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';

const ddbMock = mockClient(DynamoDBDocumentClient);

beforeEach(() => {
  ddbMock.reset();
  process.env.TABLE_NAME = 'OrdersTable';
});

function makeEvent(): APIGatewayProxyEventV2 {
  return {
    requestContext: {} as any,
    headers: {},
    isBase64Encoded: false,
    rawPath: '/orders',
    rawQueryString: '',
    routeKey: 'GET /orders',
    version: '2.0',
  } as APIGatewayProxyEventV2;
}

describe('listOrders handler', () => {
  it('returns orders sorted by createdAt DESC', async () => {
    const items = [
      {
        PK: 'ORDER#01J1',
        SK: 'METADATA',
        GSI1PK: 'ALL_ORDERS',
        GSI1SK: '2024-06-15T10:00:00.000Z#01J1',
        id: '01J1',
        customerName: 'Maria Garcia',
        status: 'pendiente',
        total: 45.50,
        createdAt: '2024-06-15T10:00:00.000Z',
      },
      {
        PK: 'ORDER#01J0',
        SK: 'METADATA',
        GSI1PK: 'ALL_ORDERS',
        GSI1SK: '2024-06-14T08:00:00.000Z#01J0',
        id: '01J0',
        customerName: 'Juan Perez',
        status: 'confirmado',
        total: 120.00,
        createdAt: '2024-06-14T08:00:00.000Z',
      },
    ];

    ddbMock.on(QueryCommand).resolves({ Items: items });

    const result = await handler(makeEvent()) as APIGatewayProxyStructuredResultV2;
    const body = JSON.parse(result.body as string);

    expect(result.statusCode).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data).toHaveLength(2);
    expect(body.data[0]).toEqual({
      id: '01J1',
      customerName: 'Maria Garcia',
      status: 'pendiente',
      total: 45.50,
      createdAt: '2024-06-15T10:00:00.000Z',
    });
    expect(body.data[1]).toEqual({
      id: '01J0',
      customerName: 'Juan Perez',
      status: 'confirmado',
      total: 120.00,
      createdAt: '2024-06-14T08:00:00.000Z',
    });
  });

  it('returns empty array when no orders exist', async () => {
    ddbMock.on(QueryCommand).resolves({ Items: [] });

    const result = await handler(makeEvent()) as APIGatewayProxyStructuredResultV2;
    const body = JSON.parse(result.body as string);

    expect(result.statusCode).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data).toEqual([]);
  });

  it('returns empty array when Items is undefined', async () => {
    ddbMock.on(QueryCommand).resolves({});

    const result = await handler(makeEvent()) as APIGatewayProxyStructuredResultV2;
    const body = JSON.parse(result.body as string);

    expect(result.statusCode).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data).toEqual([]);
  });

  it('returns 500 on DynamoDB error', async () => {
    ddbMock.on(QueryCommand).rejects(new Error('Service unavailable'));

    const result = await handler(makeEvent()) as APIGatewayProxyStructuredResultV2;
    const body = JSON.parse(result.body as string);

    expect(result.statusCode).toBe(500);
    expect(body.success).toBe(false);
    expect(body.error).toBe('Error interno del servidor');
  });

  it('queries GSI1 with correct parameters', async () => {
    let capturedInput: any;
    ddbMock.on(QueryCommand).callsFake((input) => {
      capturedInput = input;
      return { Items: [] };
    });

    await handler(makeEvent());

    expect(capturedInput).toBeDefined();
    expect(capturedInput.IndexName).toBe('GSI1');
    expect(capturedInput.KeyConditionExpression).toBe('GSI1PK = :pk');
    expect(capturedInput.ExpressionAttributeValues).toEqual({ ':pk': 'ALL_ORDERS' });
    expect(capturedInput.ScanIndexForward).toBe(false);
    expect(capturedInput.Limit).toBe(50);
  });

  it('maps only OrderSummary fields (excludes deliveryAddress, items)', async () => {
    const items = [
      {
        PK: 'ORDER#01J1',
        SK: 'METADATA',
        GSI1PK: 'ALL_ORDERS',
        GSI1SK: '2024-06-15T10:00:00.000Z#01J1',
        GSI2PK: 'DATE#2024-06-15',
        GSI2SK: 'ORDER#01J1',
        id: '01J1',
        customerName: 'Maria Garcia',
        deliveryAddress: 'Calle Falsa 123',
        items: [{ productName: 'Pizza', quantity: 2, unitPrice: 22.75 }],
        status: 'pendiente',
        total: 45.50,
        createdAt: '2024-06-15T10:00:00.000Z',
      },
    ];

    ddbMock.on(QueryCommand).resolves({ Items: items });

    const result = await handler(makeEvent()) as APIGatewayProxyStructuredResultV2;
    const body = JSON.parse(result.body as string);

    expect(body.data[0]).not.toHaveProperty('deliveryAddress');
    expect(body.data[0]).not.toHaveProperty('items');
    expect(body.data[0]).not.toHaveProperty('PK');
    expect(body.data[0]).not.toHaveProperty('SK');
    expect(body.data[0]).not.toHaveProperty('GSI1PK');
  });
});
