import { handler } from '../../src/handlers/createOrder';
import * as dynamodb from '../../src/lib/dynamodb';
import { ServiceUnavailableError } from '../../src/lib/errors';
import { APIGatewayProxyEventV2 } from 'aws-lambda';

jest.mock('../../src/lib/dynamodb');

const mockedPutItem = dynamodb.putItem as jest.MockedFunction<typeof dynamodb.putItem>;

function makeEvent(body: unknown): APIGatewayProxyEventV2 {
  return {
    body: body ? JSON.stringify(body) : undefined,
  } as unknown as APIGatewayProxyEventV2;
}

const validBody = {
  customerName: 'Juan Pérez',
  deliveryAddress: 'Calle 123, Ciudad',
  items: [
    { description: 'Pizza Margherita', quantity: 2, unitPrice: 12.5 },
    { description: 'Coca Cola', quantity: 1, unitPrice: 3.0 },
  ],
};

describe('createOrder handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedPutItem.mockResolvedValue(undefined);
  });

  it('should create an order and return 201 with order data', async () => {
    const response = await handler(makeEvent(validBody));

    expect(response.statusCode).toBe(201);
    const parsed = JSON.parse(response.body);
    expect(parsed.success).toBe(true);
    expect(parsed.data.customerName).toBe('Juan Pérez');
    expect(parsed.data.deliveryAddress).toBe('Calle 123, Ciudad');
    expect(parsed.data.items).toHaveLength(2);
    expect(parsed.data.status).toBe('pendiente');
    expect(parsed.data.total).toBe(28);
    expect(parsed.data.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    );
    expect(parsed.data.createdAt).toBeDefined();
    expect(parsed.data.updatedAt).toBeDefined();
    expect(parsed.data.createdDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('should store the order in DynamoDB with correct PK and SK', async () => {
    await handler(makeEvent(validBody));

    expect(mockedPutItem).toHaveBeenCalledTimes(1);
    const storedItem = mockedPutItem.mock.calls[0][0];
    expect(storedItem.PK).toMatch(/^ORDER#[0-9a-f-]+$/);
    expect(storedItem.SK).toBe('METADATA');
    expect(storedItem.status).toBe('pendiente');
  });

  it('should calculate total as sum of quantity * unitPrice', async () => {
    const response = await handler(makeEvent({
      customerName: 'Test',
      deliveryAddress: 'Addr',
      items: [
        { description: 'A', quantity: 3, unitPrice: 5.33 },
        { description: 'B', quantity: 2, unitPrice: 1.25 },
      ],
    }));

    const parsed = JSON.parse(response.body);
    expect(parsed.data.total).toBe(18.49);
  });

  it('should return 400 for missing customerName', async () => {
    const response = await handler(makeEvent({
      deliveryAddress: 'Addr',
      items: [{ description: 'A', quantity: 1, unitPrice: 5 }],
    }));

    expect(response.statusCode).toBe(400);
    const parsed = JSON.parse(response.body);
    expect(parsed.success).toBe(false);
    expect(parsed.error).toContain('nombre del cliente');
  });

  it('should return 400 for empty items', async () => {
    const response = await handler(makeEvent({
      customerName: 'Test',
      deliveryAddress: 'Addr',
      items: [],
    }));

    expect(response.statusCode).toBe(400);
    const parsed = JSON.parse(response.body);
    expect(parsed.success).toBe(false);
    expect(parsed.error).toContain('al menos un item');
  });

  it('should return 400 for invalid item quantity', async () => {
    const response = await handler(makeEvent({
      customerName: 'Test',
      deliveryAddress: 'Addr',
      items: [{ description: 'X', quantity: 0, unitPrice: 10 }],
    }));

    expect(response.statusCode).toBe(400);
    const parsed = JSON.parse(response.body);
    expect(parsed.success).toBe(false);
    expect(parsed.error).toContain('cantidad');
  });

  it('should return 503 when DynamoDB throws ServiceUnavailableError', async () => {
    mockedPutItem.mockRejectedValue(
      new ServiceUnavailableError('El servicio no está disponible')
    );

    const response = await handler(makeEvent(validBody));

    expect(response.statusCode).toBe(503);
    const parsed = JSON.parse(response.body);
    expect(parsed.success).toBe(false);
    expect(parsed.error).toBe('El servicio no está disponible');
  });

  it('should return 500 for unexpected errors', async () => {
    mockedPutItem.mockRejectedValue(new Error('Something went wrong'));

    const response = await handler(makeEvent(validBody));

    expect(response.statusCode).toBe(500);
    const parsed = JSON.parse(response.body);
    expect(parsed.success).toBe(false);
    expect(parsed.error).toBe('Error interno del servidor');
  });

  it('should return 500 when body is not valid JSON', async () => {
    const event = { body: 'not json' } as unknown as APIGatewayProxyEventV2;
    const response = await handler(event);

    expect(response.statusCode).toBe(500);
    const parsed = JSON.parse(response.body);
    expect(parsed.success).toBe(false);
  });
});
