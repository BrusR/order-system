import { handler } from '../../src/handlers/getDailyMetrics';
import * as dynamodb from '../../src/lib/dynamodb';

jest.mock('../../src/lib/dynamodb');

const mockedQueryItems = dynamodb.queryItems as jest.MockedFunction<typeof dynamodb.queryItems>;

describe('getDailyMetrics handler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns zeroed metrics when no orders exist today', async () => {
    mockedQueryItems.mockResolvedValue([]);

    const result = await handler();
    const body = JSON.parse(result.body);

    expect(result.statusCode).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      totalOrders: 0,
      byStatus: {
        pendiente: 0,
        confirmado: 0,
        en_camino: 0,
        entregado: 0,
      },
      totalRevenue: 0,
    });
  });

  it('correctly counts totalOrders', async () => {
    mockedQueryItems.mockResolvedValue([
      { status: 'pendiente', total: 10 },
      { status: 'confirmado', total: 20 },
      { status: 'pendiente', total: 15 },
    ]);

    const result = await handler();
    const body = JSON.parse(result.body);

    expect(body.data.totalOrders).toBe(3);
  });

  it('correctly groups orders by status including zeros', async () => {
    mockedQueryItems.mockResolvedValue([
      { status: 'pendiente', total: 10 },
      { status: 'pendiente', total: 20 },
      { status: 'entregado', total: 30 },
    ]);

    const result = await handler();
    const body = JSON.parse(result.body);

    expect(body.data.byStatus).toEqual({
      pendiente: 2,
      confirmado: 0,
      en_camino: 0,
      entregado: 1,
    });
  });

  it('calculates totalRevenue as sum of totals with 2 decimal precision', async () => {
    mockedQueryItems.mockResolvedValue([
      { status: 'pendiente', total: 10.5 },
      { status: 'confirmado', total: 20.33 },
      { status: 'en_camino', total: 5.17 },
    ]);

    const result = await handler();
    const body = JSON.parse(result.body);

    expect(body.data.totalRevenue).toBe(36);
  });

  it('rounds totalRevenue to 2 decimals', async () => {
    mockedQueryItems.mockResolvedValue([
      { status: 'pendiente', total: 1.1 },
      { status: 'pendiente', total: 2.2 },
    ]);

    const result = await handler();
    const body = JSON.parse(result.body);

    expect(body.data.totalRevenue).toBe(3.3);
  });

  it('queries CreatedDateIndex GSI with today date', async () => {
    mockedQueryItems.mockResolvedValue([]);
    const today = new Date().toISOString().split('T')[0];

    await handler();

    expect(mockedQueryItems).toHaveBeenCalledWith({
      IndexName: 'CreatedDateIndex',
      KeyConditionExpression: 'createdDate = :date',
      ExpressionAttributeValues: { ':date': today },
    });
  });

  it('returns 503 when DynamoDB throws an error', async () => {
    mockedQueryItems.mockRejectedValue(new Error('DynamoDB connection error'));

    const result = await handler();
    const body = JSON.parse(result.body);

    expect(result.statusCode).toBe(503);
    expect(body.success).toBe(false);
    expect(body.error).toBe('Las métricas no están disponibles temporalmente');
  });

  it('returns 503 when ServiceUnavailableError is thrown', async () => {
    const { ServiceUnavailableError } = await import('../../src/lib/errors');
    mockedQueryItems.mockRejectedValue(
      new ServiceUnavailableError('Servicio no disponible')
    );

    const result = await handler();
    const body = JSON.parse(result.body);

    expect(result.statusCode).toBe(503);
    expect(body.success).toBe(false);
    expect(body.error).toBe('Servicio no disponible');
  });

  it('handles orders with missing total gracefully', async () => {
    mockedQueryItems.mockResolvedValue([
      { status: 'pendiente', total: 10 },
      { status: 'confirmado' },
    ]);

    const result = await handler();
    const body = JSON.parse(result.body);

    expect(body.data.totalOrders).toBe(2);
    expect(body.data.totalRevenue).toBe(10);
  });
});
