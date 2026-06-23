import { handler } from '../../src/handlers/createOrder';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';

const ddbMock = mockClient(DynamoDBDocumentClient);

beforeEach(() => {
  ddbMock.reset();
  process.env.TABLE_NAME = 'OrdersTable';
});

function makeEvent(body: unknown): APIGatewayProxyEventV2 {
  return {
    body: typeof body === 'string' ? body : JSON.stringify(body),
    requestContext: {} as any,
    headers: { 'content-type': 'application/json' },
    isBase64Encoded: false,
    rawPath: '/orders',
    rawQueryString: '',
    routeKey: 'POST /orders',
    version: '2.0',
  } as APIGatewayProxyEventV2;
}

function validOrderBody() {
  return {
    customerName: 'Juan Perez',
    deliveryAddress: 'Calle Falsa 123, Ciudad',
    items: [
      { productName: 'Pizza Margherita', quantity: 2, unitPrice: 12.50 },
      { productName: 'Coca Cola 500ml', quantity: 3, unitPrice: 3.00 },
    ],
  };
}

describe('createOrder handler', () => {
  describe('happy path', () => {
    it('creates an order and returns 201 with correct structure', async () => {
      ddbMock.on(PutCommand).resolves({});

      const result = await handler(makeEvent(validOrderBody())) as APIGatewayProxyStructuredResultV2;
      const body = JSON.parse(result.body as string);

      expect(result.statusCode).toBe(201);
      expect(body.success).toBe(true);
      expect(body.data).toBeDefined();
      expect(body.data.id).toBeDefined();
      expect(body.data.id).toHaveLength(26); // ULID length
      expect(body.data.customerName).toBe('Juan Perez');
      expect(body.data.deliveryAddress).toBe('Calle Falsa 123, Ciudad');
      expect(body.data.items).toHaveLength(2);
      expect(body.data.status).toBe('pendiente');
      expect(body.data.total).toBe(34.00); // (2*12.50) + (3*3.00) = 25 + 9 = 34
      expect(body.data.createdAt).toBeDefined();
      // Verify ISO 8601 format
      expect(new Date(body.data.createdAt).toISOString()).toBe(body.data.createdAt);
    });

    it('stores the order in DynamoDB with correct record structure', async () => {
      ddbMock.on(PutCommand).resolves({});

      await handler(makeEvent(validOrderBody()));

      const calls = ddbMock.commandCalls(PutCommand);
      expect(calls).toHaveLength(1);

      const commandInput = calls[0].args[0].input as any;
      const item = commandInput.Item ?? commandInput.item;

      expect(item.PK).toMatch(/^ORDER#/);
      expect(item.SK).toBe('METADATA');
      expect(item.GSI1PK).toBe('ALL_ORDERS');
      expect(item.GSI1SK).toBeDefined();
      expect(item.GSI2PK).toMatch(/^DATE#\d{4}-\d{2}-\d{2}$/);
      expect(item.GSI2SK).toMatch(/^ORDER#/);
      expect(item.customerName).toBe('Juan Perez');
      expect(item.status).toBe('pendiente');
    });
  });

  describe('missing required fields → 400', () => {
    it('returns 400 when customerName is missing', async () => {
      const body = validOrderBody();
      delete (body as any).customerName;

      const result = await handler(makeEvent(body)) as APIGatewayProxyStructuredResultV2;
      const parsed = JSON.parse(result.body as string);

      expect(result.statusCode).toBe(400);
      expect(parsed.success).toBe(false);
      expect(parsed.error).toBeDefined();
      expect(parsed.error).toContain('customerName');
    });

    it('returns 400 when deliveryAddress is missing', async () => {
      const body = validOrderBody();
      delete (body as any).deliveryAddress;

      const result = await handler(makeEvent(body)) as APIGatewayProxyStructuredResultV2;
      const parsed = JSON.parse(result.body as string);

      expect(result.statusCode).toBe(400);
      expect(parsed.success).toBe(false);
      expect(parsed.error).toContain('deliveryAddress');
    });

    it('returns 400 when items array is empty', async () => {
      const body = { ...validOrderBody(), items: [] };

      const result = await handler(makeEvent(body)) as APIGatewayProxyStructuredResultV2;
      const parsed = JSON.parse(result.body as string);

      expect(result.statusCode).toBe(400);
      expect(parsed.success).toBe(false);
      expect(parsed.error).toContain('items');
    });
  });

  describe('invalid item values → 400', () => {
    it('returns 400 when item quantity is 0', async () => {
      const body = {
        ...validOrderBody(),
        items: [{ productName: 'Pizza', quantity: 0, unitPrice: 10.00 }],
      };

      const result = await handler(makeEvent(body)) as APIGatewayProxyStructuredResultV2;
      const parsed = JSON.parse(result.body as string);

      expect(result.statusCode).toBe(400);
      expect(parsed.success).toBe(false);
      expect(parsed.error).toContain('quantity');
    });

    it('returns 400 when item quantity exceeds 10000', async () => {
      const body = {
        ...validOrderBody(),
        items: [{ productName: 'Pizza', quantity: 10001, unitPrice: 10.00 }],
      };

      const result = await handler(makeEvent(body)) as APIGatewayProxyStructuredResultV2;
      const parsed = JSON.parse(result.body as string);

      expect(result.statusCode).toBe(400);
      expect(parsed.success).toBe(false);
      expect(parsed.error).toContain('quantity');
    });

    it('returns 400 when item unitPrice is negative', async () => {
      const body = {
        ...validOrderBody(),
        items: [{ productName: 'Pizza', quantity: 1, unitPrice: -5.00 }],
      };

      const result = await handler(makeEvent(body)) as APIGatewayProxyStructuredResultV2;
      const parsed = JSON.parse(result.body as string);

      expect(result.statusCode).toBe(400);
      expect(parsed.success).toBe(false);
      expect(parsed.error).toContain('unitPrice');
    });

    it('returns 400 when item unitPrice exceeds 999999.99', async () => {
      const body = {
        ...validOrderBody(),
        items: [{ productName: 'Pizza', quantity: 1, unitPrice: 1000000.00 }],
      };

      const result = await handler(makeEvent(body)) as APIGatewayProxyStructuredResultV2;
      const parsed = JSON.parse(result.body as string);

      expect(result.statusCode).toBe(400);
      expect(parsed.success).toBe(false);
      expect(parsed.error).toContain('unitPrice');
    });
  });

  describe('invalid JSON body → 400', () => {
    it('returns 400 when body is not valid JSON', async () => {
      const event = makeEvent('this is not json{{{');

      const result = await handler(event) as APIGatewayProxyStructuredResultV2;
      const parsed = JSON.parse(result.body as string);

      expect(result.statusCode).toBe(400);
      expect(parsed.success).toBe(false);
      expect(parsed.error).toContain('JSON');
    });
  });

  describe('DynamoDB error → 500', () => {
    it('returns 500 when DynamoDB PutCommand fails', async () => {
      ddbMock.on(PutCommand).rejects(new Error('Service unavailable'));

      const result = await handler(makeEvent(validOrderBody())) as APIGatewayProxyStructuredResultV2;
      const parsed = JSON.parse(result.body as string);

      expect(result.statusCode).toBe(500);
      expect(parsed.success).toBe(false);
      expect(parsed.error).toBe('Error interno del servidor');
    });
  });
});
