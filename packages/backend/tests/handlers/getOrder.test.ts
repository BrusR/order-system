import { handler } from '../../src/handlers/getOrder';
import * as dynamodb from '../../src/lib/dynamodb';
import { APIGatewayProxyEventV2 } from 'aws-lambda';

jest.mock('../../src/lib/dynamodb');

const mockedGetItem = dynamodb.getItem as jest.MockedFunction<typeof dynamodb.getItem>;

function makeEvent(id?: string): APIGatewayProxyEventV2 {
  return {
    pathParameters: id !== undefined ? { id } : undefined,
  } as unknown as APIGatewayProxyEventV2;
}

describe('getOrder handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 400 when id is missing', async () => {
    const event = makeEvent(undefined);
    const result = await handler(event);

    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body as string);
    expect(body.success).toBe(false);
    expect(body.error).toBe('El identificador proporcionado no es válido');
  });

  it('returns 400 when id is empty string', async () => {
    const event = makeEvent('');
    const result = await handler(event);

    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body as string);
    expect(body.success).toBe(false);
    expect(body.error).toBe('El identificador proporcionado no es válido');
  });

  it('returns 400 when id is not a valid UUID', async () => {
    const event = makeEvent('not-a-uuid');
    const result = await handler(event);

    expect(result.statusCode).toBe(400);
    const body = JSON.parse(result.body as string);
    expect(body.success).toBe(false);
    expect(body.error).toBe('El identificador proporcionado no es válido');
  });

  it('returns 404 when order is not found', async () => {
    const id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
    mockedGetItem.mockResolvedValue(undefined);

    const event = makeEvent(id);
    const result = await handler(event);

    expect(result.statusCode).toBe(404);
    const body = JSON.parse(result.body as string);
    expect(body.success).toBe(false);
    expect(body.error).toBe('El pedido no fue encontrado');
    expect(mockedGetItem).toHaveBeenCalledWith(`ORDER#${id}`, 'METADATA');
  });

  it('returns 200 with order detail including calculated total', async () => {
    const id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
    const storedOrder = {
      id,
      customerName: 'Juan Pérez',
      deliveryAddress: 'Calle 123',
      items: [
        { description: 'Pizza', quantity: 2, unitPrice: 10.5 },
        { description: 'Refresco', quantity: 3, unitPrice: 2.0 },
      ],
      status: 'pendiente',
      createdAt: '2024-01-15T10:00:00.000Z',
      updatedAt: '2024-01-15T10:00:00.000Z',
      createdDate: '2024-01-15',
      total: 27,
    };

    mockedGetItem.mockResolvedValue(storedOrder);

    const event = makeEvent(id);
    const result = await handler(event);

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body as string);
    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      id,
      customerName: 'Juan Pérez',
      deliveryAddress: 'Calle 123',
      items: [
        { description: 'Pizza', quantity: 2, unitPrice: 10.5 },
        { description: 'Refresco', quantity: 3, unitPrice: 2.0 },
      ],
      status: 'pendiente',
      total: 27,
      createdAt: '2024-01-15T10:00:00.000Z',
      updatedAt: '2024-01-15T10:00:00.000Z',
    });
  });

  it('calculates total correctly with floating point precision', async () => {
    const id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
    const storedOrder = {
      id,
      customerName: 'María',
      deliveryAddress: 'Av 456',
      items: [
        { description: 'Item A', quantity: 3, unitPrice: 0.1 },
        { description: 'Item B', quantity: 1, unitPrice: 0.2 },
      ],
      status: 'confirmado',
      createdAt: '2024-01-15T10:00:00.000Z',
      updatedAt: '2024-01-15T11:00:00.000Z',
      createdDate: '2024-01-15',
      total: 0.5,
    };

    mockedGetItem.mockResolvedValue(storedOrder);

    const event = makeEvent(id);
    const result = await handler(event);

    expect(result.statusCode).toBe(200);
    const body = JSON.parse(result.body as string);
    // 3 * 0.1 + 1 * 0.2 = 0.5
    expect(body.data.total).toBe(0.5);
  });

  it('returns 500 when an unexpected error occurs', async () => {
    const id = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
    mockedGetItem.mockRejectedValue(new Error('DynamoDB connection failed'));

    const event = makeEvent(id);
    const result = await handler(event);

    expect(result.statusCode).toBe(500);
    const body = JSON.parse(result.body as string);
    expect(body.success).toBe(false);
    expect(body.error).toBe('Error interno del servidor');
  });
});
