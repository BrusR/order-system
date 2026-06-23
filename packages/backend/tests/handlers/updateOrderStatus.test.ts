import { handler } from '../../src/handlers/updateOrderStatus';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';

const ddbMock = mockClient(DynamoDBDocumentClient);

beforeEach(() => {
  ddbMock.reset();
  process.env.TABLE_NAME = 'OrdersTable';
});

function makeEvent(id: string, body: object | string): APIGatewayProxyEventV2 {
  return {
    pathParameters: { id },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    requestContext: {} as any,
    headers: {},
    isBase64Encoded: false,
    rawPath: `/orders/${id}/status`,
    rawQueryString: '',
    routeKey: 'PATCH /orders/{id}/status',
    version: '2.0',
  } as APIGatewayProxyEventV2;
}

function makeOrderRecord(id: string, status: string) {
  return {
    PK: `ORDER#${id}`,
    SK: 'METADATA',
    GSI1PK: 'ALL_ORDERS',
    GSI1SK: `2024-06-15T10:00:00.000Z#${id}`,
    GSI2PK: 'DATE#2024-06-15',
    GSI2SK: `ORDER#${id}`,
    id,
    customerName: 'Maria Garcia',
    deliveryAddress: 'Calle Falsa 123',
    items: [{ productName: 'Pizza', quantity: 2, unitPrice: 22.75 }],
    status,
    total: 45.50,
    createdAt: '2024-06-15T10:00:00.000Z',
  };
}

async function invoke(event: APIGatewayProxyEventV2) {
  const result = (await handler(event)) as APIGatewayProxyStructuredResultV2;
  return {
    statusCode: result.statusCode!,
    body: JSON.parse(result.body as string),
  };
}

// Valid 26-character ULID IDs for tests
const ID_A = '01KVREKFD0WJ4F8D0T7B02NSBD';
const ID_B = '01KVREKFD2C73PXDRSBV5NC4HF';
const ID_C = '01KVREKFD36YSY6QS8BF48J8YY';
const ID_D = '01KVREKFD3AZ39FCJTKN4RXTAK';
const ID_E = '01KVREKFD38ATQFK003MTXF12A';

describe('updateOrderStatus handler', () => {
  describe('valid transitions', () => {
    it('transitions pendiente → confirmado', async () => {
      ddbMock.on(GetCommand).resolves({ Item: makeOrderRecord(ID_A, 'pendiente') });
      ddbMock.on(UpdateCommand).resolves({});

      const { statusCode, body } = await invoke(makeEvent(ID_A, { status: 'confirmado' }));

      expect(statusCode).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data).toEqual({ id: ID_A, status: 'confirmado' });
    });

    it('transitions confirmado → en_camino', async () => {
      ddbMock.on(GetCommand).resolves({ Item: makeOrderRecord(ID_B, 'confirmado') });
      ddbMock.on(UpdateCommand).resolves({});

      const { statusCode, body } = await invoke(makeEvent(ID_B, { status: 'en_camino' }));

      expect(statusCode).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data).toEqual({ id: ID_B, status: 'en_camino' });
    });

    it('transitions en_camino → entregado', async () => {
      ddbMock.on(GetCommand).resolves({ Item: makeOrderRecord(ID_C, 'en_camino') });
      ddbMock.on(UpdateCommand).resolves({});

      const { statusCode, body } = await invoke(makeEvent(ID_C, { status: 'entregado' }));

      expect(statusCode).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data).toEqual({ id: ID_C, status: 'entregado' });
    });
  });

  describe('invalid transitions', () => {
    it('rejects pendiente → en_camino (skipping step)', async () => {
      ddbMock.on(GetCommand).resolves({ Item: makeOrderRecord(ID_A, 'pendiente') });

      const { statusCode, body } = await invoke(makeEvent(ID_A, { status: 'en_camino' }));

      expect(statusCode).toBe(400);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Transición inválida');
    });

    it('rejects entregado → confirmado (already delivered)', async () => {
      ddbMock.on(GetCommand).resolves({ Item: makeOrderRecord(ID_B, 'entregado') });

      const { statusCode, body } = await invoke(makeEvent(ID_B, { status: 'confirmado' }));

      expect(statusCode).toBe(400);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Transición inválida');
    });

    it('rejects confirmado → pendiente (backward transition)', async () => {
      ddbMock.on(GetCommand).resolves({ Item: makeOrderRecord(ID_C, 'confirmado') });

      const { statusCode, body } = await invoke(makeEvent(ID_C, { status: 'pendiente' }));

      expect(statusCode).toBe(400);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Transición inválida');
    });
  });

  describe('error cases', () => {
    it('returns 404 when order not found', async () => {
      ddbMock.on(GetCommand).resolves({ Item: undefined });

      const { statusCode, body } = await invoke(makeEvent(ID_D, { status: 'confirmado' }));

      expect(statusCode).toBe(404);
      expect(body.success).toBe(false);
      expect(body.error).toContain('no encontrado');
    });

    it('returns 400 for invalid ID format', async () => {
      const { statusCode, body } = await invoke(makeEvent('invalid-id', { status: 'confirmado' }));

      expect(statusCode).toBe(400);
      expect(body.success).toBe(false);
    });

    it('returns 400 for invalid target status value', async () => {
      const { statusCode, body } = await invoke(makeEvent(ID_E, { status: 'cancelled' }));

      expect(statusCode).toBe(400);
      expect(body.success).toBe(false);
      expect(body.error).toContain('Estado inválido');
    });

    it('returns 400 for missing status in body', async () => {
      const { statusCode, body } = await invoke(makeEvent(ID_E, {}));

      expect(statusCode).toBe(400);
      expect(body.success).toBe(false);
    });

    it('returns 400 for invalid JSON body', async () => {
      const { statusCode, body } = await invoke(makeEvent(ID_E, 'not-json'));

      expect(statusCode).toBe(400);
      expect(body.success).toBe(false);
    });

    it('returns 400 when no ID provided', async () => {
      const event = {
        pathParameters: {},
        body: JSON.stringify({ status: 'confirmado' }),
        requestContext: {} as any,
        headers: {},
        isBase64Encoded: false,
        rawPath: '/orders//status',
        rawQueryString: '',
        routeKey: 'PATCH /orders/{id}/status',
        version: '2.0',
      } as APIGatewayProxyEventV2;

      const { statusCode, body } = await invoke(event);

      expect(statusCode).toBe(400);
      expect(body.success).toBe(false);
    });

    it('returns 500 on unexpected DynamoDB error', async () => {
      ddbMock.on(GetCommand).rejects(new Error('Service unavailable'));

      const { statusCode, body } = await invoke(makeEvent(ID_A, { status: 'confirmado' }));

      expect(statusCode).toBe(500);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Error interno del servidor');
    });
  });

  describe('DynamoDB interactions', () => {
    it('fetches order with correct key', async () => {
      ddbMock.on(GetCommand).resolves({ Item: makeOrderRecord(ID_D, 'pendiente') });
      ddbMock.on(UpdateCommand).resolves({});

      await invoke(makeEvent(ID_D, { status: 'confirmado' }));

      const getCall = ddbMock.commandCalls(GetCommand)[0];
      expect(getCall.args[0].input).toEqual({
        TableName: 'OrdersTable',
        Key: { PK: `ORDER#${ID_D}`, SK: 'METADATA' },
      });
    });

    it('updates with condition expression for optimistic locking', async () => {
      ddbMock.on(GetCommand).resolves({ Item: makeOrderRecord(ID_E, 'pendiente') });
      ddbMock.on(UpdateCommand).resolves({});

      await invoke(makeEvent(ID_E, { status: 'confirmado' }));

      const updateCall = ddbMock.commandCalls(UpdateCommand)[0];
      const input = updateCall.args[0].input;

      expect(input.TableName).toBe('OrdersTable');
      expect(input.Key).toEqual({ PK: `ORDER#${ID_E}`, SK: 'METADATA' });
      expect(input.UpdateExpression).toBe('SET #status = :newStatus');
      expect(input.ConditionExpression).toBe('#status = :currentStatus');
      expect(input.ExpressionAttributeNames).toEqual({ '#status': 'status' });
      expect(input.ExpressionAttributeValues).toEqual({
        ':newStatus': 'confirmado',
        ':currentStatus': 'pendiente',
      });
    });
  });
});
