import { handler } from '../../src/handlers/createOrder';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';

const ddbMock = mockClient(DynamoDBDocumentClient);

function makeEvent(body: unknown): APIGatewayProxyEventV2 {
  return {
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
    requestContext: {} as any,
    isBase64Encoded: false,
    rawPath: '/orders',
    rawQueryString: '',
    routeKey: 'POST /orders',
    version: '2.0',
  } as APIGatewayProxyEventV2;
}

const validBody = {
  customerName: 'Juan Pérez',
  deliveryAddress: 'Calle 123, Ciudad',
  items: [
    { productName: 'Pizza Margherita', quantity: 2, unitPrice: 12.5 },
    { productName: 'Coca Cola', quantity: 3, unitPrice: 3.0 },
  ],
};

describe('createOrder handler', () => {
  beforeEach(() => {
    ddbMock.reset();
    process.env.TABLE_NAME = 'test-table';
  });

  afterAll(() => {
    delete process.env.TABLE_NAME;
  });

  describe('happy path', () => {
    it('should create an order and return 201', async () => {
      ddbMock.on(PutCommand).resolves({});

      const result = (await handler(makeEvent(validBody))) as APIGatewayProxyStructuredResultV2;

      expect(result.statusCode).toBe(201);
      const body = JSON.parse(result.body as string);
      expect(body.success).toBe(true);
      expect(body.data.customerName).toBe('Juan Pérez');
      expect(body.data.deliveryAddress).toBe('Calle 123, Ciudad');
      expect(body.data.items).toHaveLength(2);
      expect(body.data.status).toBe('pendiente');
      expect(body.data.total).toBe(34.0);
      expect(body.data.id).toBeDefined();
      expect(body.data.id).toHaveLength(26);
      expect(body.data.createdAt).toBeDefined();
    });

    it('should store the record in DynamoDB with correct keys', async () => {
      ddbMock.on(PutCommand).resolves({});

      await handler(makeEvent(validBody));

      const call = ddbMock.commandCalls(PutCommand)[0];
      const item = call.args[0].input.Item!;

      expect(item.PK).toMatch(/^ORDER#[0-9A-HJKMNP-TV-Z]{26}$/);
      expect(item.SK).toBe('METADATA');
      expect(item.GSI1PK).toBe('ALL_ORDERS');
      expect(item.GSI1SK).toMatch(/^\d{4}-\d{2}-\d{2}T.+#[0-9A-HJKMNP-TV-Z]{26}$/);
      expect(item.GSI2PK).toMatch(/^DATE#\d{4}-\d{2}-\d{2}$/);
      expect(item.GSI2SK).toMatch(/^ORDER#[0-9A-HJKMNP-TV-Z]{26}$/);
    });

    it('should store estimatedDelivery approximately 45 minutes in the future', async () => {
      ddbMock.on(PutCommand).resolves({});

      const before = Date.now();
      await handler(makeEvent(validBody));
      const after = Date.now();

      const call = ddbMock.commandCalls(PutCommand)[0];
      const item = call.args[0].input.Item!;

      expect(item.estimatedDelivery).toBeDefined();
      const estimatedTime = new Date(item.estimatedDelivery).getTime();
      const expectedMin = before + 45 * 60000;
      const expectedMax = after + 45 * 60000;
      expect(estimatedTime).toBeGreaterThanOrEqual(expectedMin);
      expect(estimatedTime).toBeLessThanOrEqual(expectedMax);
    });

    it('should calculate total correctly', async () => {
      ddbMock.on(PutCommand).resolves({});

      const body = {
        customerName: 'Test',
        deliveryAddress: 'Address',
        items: [
          { productName: 'Item A', quantity: 3, unitPrice: 10.33 },
        ],
      };

      const result = (await handler(makeEvent(body))) as APIGatewayProxyStructuredResultV2;
      const parsed = JSON.parse(result.body as string);

      expect(parsed.data.total).toBe(30.99);
    });
  });

  describe('validation errors (400)', () => {
    it('should return 400 for invalid JSON body', async () => {
      const event = makeEvent('not valid json');

      const result = (await handler(event)) as APIGatewayProxyStructuredResultV2;

      expect(result.statusCode).toBe(400);
      const body = JSON.parse(result.body as string);
      expect(body.success).toBe(false);
      expect(body.error).toContain('JSON');
    });

    it('should return 400 when customerName is missing', async () => {
      ddbMock.on(PutCommand).resolves({});

      const body = { ...validBody, customerName: undefined };
      const result = (await handler(makeEvent(body))) as APIGatewayProxyStructuredResultV2;

      expect(result.statusCode).toBe(400);
      const parsed = JSON.parse(result.body as string);
      expect(parsed.success).toBe(false);
      expect(parsed.error).toBeDefined();
    });

    it('should return 400 when items is empty', async () => {
      ddbMock.on(PutCommand).resolves({});

      const body = { ...validBody, items: [] };
      const result = (await handler(makeEvent(body))) as APIGatewayProxyStructuredResultV2;

      expect(result.statusCode).toBe(400);
      const parsed = JSON.parse(result.body as string);
      expect(parsed.success).toBe(false);
    });

    it('should return 400 when deliveryAddress is whitespace only', async () => {
      ddbMock.on(PutCommand).resolves({});

      const body = { ...validBody, deliveryAddress: '   ' };
      const result = (await handler(makeEvent(body))) as APIGatewayProxyStructuredResultV2;

      expect(result.statusCode).toBe(400);
      const parsed = JSON.parse(result.body as string);
      expect(parsed.success).toBe(false);
    });

    it('should return 400 when item quantity is out of range', async () => {
      ddbMock.on(PutCommand).resolves({});

      const body = {
        ...validBody,
        items: [{ productName: 'X', quantity: 0, unitPrice: 5 }],
      };
      const result = (await handler(makeEvent(body))) as APIGatewayProxyStructuredResultV2;

      expect(result.statusCode).toBe(400);
      const parsed = JSON.parse(result.body as string);
      expect(parsed.success).toBe(false);
    });
  });

  describe('DynamoDB errors (500)', () => {
    it('should return 500 when DynamoDB throws', async () => {
      ddbMock.on(PutCommand).rejects(new Error('Service unavailable'));

      const result = (await handler(makeEvent(validBody))) as APIGatewayProxyStructuredResultV2;

      expect(result.statusCode).toBe(500);
      const body = JSON.parse(result.body as string);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Error interno del servidor');
    });
  });
});
