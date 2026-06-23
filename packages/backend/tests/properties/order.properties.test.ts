import { handler as listOrdersHandler } from '../../src/handlers/listOrders';
import { handler as getDailyMetricsHandler } from '../../src/handlers/getDailyMetrics';
import { handler as createOrderHandler } from '../../src/handlers/createOrder';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, QueryCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import fc from 'fast-check';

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

describe('Integration Property Tests', () => {
  /**
   * Feature: order-management, Property 6: List ordering invariant
   * **Validates: Requirements 2.1**
   */
  describe('Property 6: List ordering invariant', () => {
    it('should return orders in descending createdAt order with at most 50 entries', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 1, max: 60 }).chain((n) =>
            fc.tuple(
              fc.constant(n),
              fc.array(
                fc.date({
                  min: new Date('2020-01-01T00:00:00.000Z'),
                  max: new Date('2025-12-31T23:59:59.999Z'),
                }),
                { minLength: n, maxLength: n }
              )
            )
          ),
          async ([n, dates]) => {
            // Build order records with the generated dates
            const records = dates.map((date, index) => {
              const id = `ORDER${String(index).padStart(4, '0')}`;
              const createdAt = date.toISOString();
              return {
                PK: `ORDER#${id}`,
                SK: 'METADATA',
                GSI1PK: 'ALL_ORDERS',
                GSI1SK: `${createdAt}#${id}`,
                GSI2PK: `DATE#${createdAt.slice(0, 10)}`,
                GSI2SK: `ORDER#${id}`,
                id,
                customerName: `Customer ${index}`,
                deliveryAddress: `Address ${index}`,
                items: [{ productName: 'Item', quantity: 1, unitPrice: 10.0 }],
                status: 'pendiente' as const,
                total: 10.0,
                createdAt,
              };
            });

            // Sort records by GSI1SK DESC (simulating DynamoDB GSI1 with ScanIndexForward=false)
            const sortedRecords = [...records].sort((a, b) =>
              b.GSI1SK.localeCompare(a.GSI1SK)
            );

            // DynamoDB returns at most Limit=50 from the query
            const dbResponse = sortedRecords.slice(0, 50);

            ddbMock.reset();
            ddbMock.on(QueryCommand).resolves({ Items: dbResponse });

            // Call the handler
            const result = await listOrdersHandler(makeEvent());
            const res = result as APIGatewayProxyStructuredResultV2;
            const body = JSON.parse(res.body as string);

            expect(body.success).toBe(true);

            const returnedOrders = body.data;

            // At most 50 results
            expect(returnedOrders.length).toBeLessThanOrEqual(50);

            // If we generated more than 50, we should get exactly 50
            if (n > 50) {
              expect(returnedOrders.length).toBe(50);
            } else {
              expect(returnedOrders.length).toBe(n);
            }

            // Verify descending order by createdAt
            for (let i = 1; i < returnedOrders.length; i++) {
              const prev = new Date(returnedOrders[i - 1].createdAt).getTime();
              const curr = new Date(returnedOrders[i].createdAt).getTime();
              expect(prev).toBeGreaterThanOrEqual(curr);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });


  /**
   * Feature: order-management, Property 7: Daily metrics aggregation
   * **Validates: Requirements 5.1, 5.2, 5.3**
   */
  describe('Property 7: Daily metrics aggregation', () => {
    const ALL_STATUSES = ['pendiente', 'confirmado', 'en_camino', 'entregado'] as const;

    it('should correctly aggregate totalOrders, ordersByStatus, and totalRevenue for today\'s orders', async () => {
      const orderRecordArb = fc.record({
        id: fc.uuid(),
        status: fc.constantFrom(...ALL_STATUSES),
        total: fc.double({ min: 0, max: 999999.99, noNaN: true, noDefaultInfinity: true }).map(
          (v) => Math.round(v * 100) / 100
        ),
      });

      const metricsEvent = {} as APIGatewayProxyEventV2;

      await fc.assert(
        fc.asyncProperty(
          fc.array(orderRecordArb, { minLength: 0, maxLength: 30 }),
          async (orders) => {
            ddbMock.reset();
            process.env.TABLE_NAME = 'OrdersTable';

            // The handler queries GSI2 for today's orders.
            // We mock DynamoDB to return these records as today's orders.
            ddbMock.on(QueryCommand).resolves({
              Items: orders.map((o) => ({
                id: o.id,
                status: o.status,
                total: o.total,
              })),
            });

            const result = (await getDailyMetricsHandler(metricsEvent)) as APIGatewayProxyStructuredResultV2;
            const body = JSON.parse(result.body as string);

            expect(body.success).toBe(true);

            // Verify totalOrders = count of records
            expect(body.data.totalOrders).toBe(orders.length);

            // Verify ordersByStatus matches manual count
            const expectedByStatus: Record<string, number> = {
              pendiente: 0,
              confirmado: 0,
              en_camino: 0,
              entregado: 0,
            };
            for (const order of orders) {
              expectedByStatus[order.status]++;
            }
            expect(body.data.ordersByStatus).toEqual(expectedByStatus);

            // Verify totalRevenue = sum of totals, rounded to 2 decimals
            const expectedRevenue =
              Math.round(orders.reduce((sum, o) => sum + o.total, 0) * 100) / 100;
            expect(body.data.totalRevenue).toBe(expectedRevenue);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});


// Generators for valid order creation requests (Property 10)
const validProductNameArb = fc.string({ minLength: 1, maxLength: 200 }).filter((s) => s.trim().length > 0);
const validQuantityArb = fc.integer({ min: 1, max: 10000 });
const validUnitPriceArb = fc
  .double({ min: 0.01, max: 999999.99, noNaN: true, noDefaultInfinity: true })
  .map((v) => Math.round(v * 100) / 100);

const validOrderItemArb = fc.record({
  productName: validProductNameArb,
  quantity: validQuantityArb,
  unitPrice: validUnitPriceArb,
});

const validCustomerNameArb = fc.string({ minLength: 1, maxLength: 200 }).filter((s) => s.trim().length > 0);
const validDeliveryAddressArb = fc.string({ minLength: 1, maxLength: 500 }).filter((s) => s.trim().length > 0);

const validCreateOrderRequestArb = fc.record({
  customerName: validCustomerNameArb,
  deliveryAddress: validDeliveryAddressArb,
  items: fc.array(validOrderItemArb, { minLength: 1, maxLength: 100 }),
});

function makeCreateOrderEvent(body: unknown): APIGatewayProxyEventV2 {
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

/**
 * Feature: order-management, Property 10: Order ID uniqueness
 * **Validates: Requirements 1.2**
 */
describe('Property 10: Order ID uniqueness', () => {
  it('all order IDs are distinct strings when creating N orders', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(validCreateOrderRequestArb, { minLength: 2, maxLength: 20 }),
        async (orderRequests) => {
          ddbMock.reset();
          ddbMock.on(PutCommand).resolves({});

          const orderIds: string[] = [];

          for (const request of orderRequests) {
            const result = (await createOrderHandler(
              makeCreateOrderEvent(request)
            )) as APIGatewayProxyStructuredResultV2;
            const body = JSON.parse(result.body as string);

            // Ensure order was created successfully
            expect(result.statusCode).toBe(201);
            expect(body.success).toBe(true);
            expect(body.data.id).toBeDefined();

            orderIds.push(body.data.id);
          }

          // Verify all IDs are distinct using a Set
          const uniqueIds = new Set(orderIds);
          expect(uniqueIds.size).toBe(orderIds.length);
        }
      ),
      { numRuns: 100 }
    );
  });
});
