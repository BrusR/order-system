import { handler } from '../../src/handlers/getDailyMetrics';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';

const ddbMock = mockClient(DynamoDBDocumentClient);

const mockEvent = {} as APIGatewayProxyEventV2;

function parseBody(result: APIGatewayProxyStructuredResultV2) {
  return JSON.parse(result.body || '{}');
}

beforeEach(() => {
  ddbMock.reset();
  process.env.TABLE_NAME = 'test-table';
});

describe('getDailyMetrics handler', () => {
  describe('with orders today', () => {
    it('should return correct aggregated metrics', async () => {
      ddbMock.on(QueryCommand).resolves({
        Items: [
          { id: '1', status: 'pendiente', total: 25.50 },
          { id: '2', status: 'confirmado', total: 30.00 },
          { id: '3', status: 'pendiente', total: 15.75 },
          { id: '4', status: 'entregado', total: 42.00 },
        ],
      });

      const result = await handler(mockEvent) as APIGatewayProxyStructuredResultV2;

      expect(result.statusCode).toBe(200);
      const body = parseBody(result);
      expect(body.success).toBe(true);
      expect(body.data.totalOrders).toBe(4);
      expect(body.data.ordersByStatus).toEqual({
        pendiente: 2,
        confirmado: 1,
        en_camino: 0,
        entregado: 1,
      });
      expect(body.data.totalRevenue).toBe(113.25);
    });

    it('should round totalRevenue to 2 decimal places', async () => {
      ddbMock.on(QueryCommand).resolves({
        Items: [
          { id: '1', status: 'pendiente', total: 10.1 },
          { id: '2', status: 'pendiente', total: 10.2 },
        ],
      });

      const result = await handler(mockEvent) as APIGatewayProxyStructuredResultV2;

      const body = parseBody(result);
      expect(body.data.totalRevenue).toBe(20.3);
    });

    it('should count all statuses correctly', async () => {
      ddbMock.on(QueryCommand).resolves({
        Items: [
          { id: '1', status: 'pendiente', total: 10 },
          { id: '2', status: 'confirmado', total: 20 },
          { id: '3', status: 'en_camino', total: 30 },
          { id: '4', status: 'entregado', total: 40 },
        ],
      });

      const result = await handler(mockEvent) as APIGatewayProxyStructuredResultV2;

      const body = parseBody(result);
      expect(body.data.ordersByStatus).toEqual({
        pendiente: 1,
        confirmado: 1,
        en_camino: 1,
        entregado: 1,
      });
    });
  });

  describe('with no orders today', () => {
    it('should return zero metrics when no items returned', async () => {
      ddbMock.on(QueryCommand).resolves({
        Items: [],
      });

      const result = await handler(mockEvent) as APIGatewayProxyStructuredResultV2;

      expect(result.statusCode).toBe(200);
      const body = parseBody(result);
      expect(body.success).toBe(true);
      expect(body.data).toEqual({
        totalOrders: 0,
        ordersByStatus: {
          pendiente: 0,
          confirmado: 0,
          en_camino: 0,
          entregado: 0,
        },
        totalRevenue: 0,
      });
    });

    it('should return zero metrics when Items is undefined', async () => {
      ddbMock.on(QueryCommand).resolves({});

      const result = await handler(mockEvent) as APIGatewayProxyStructuredResultV2;

      expect(result.statusCode).toBe(200);
      const body = parseBody(result);
      expect(body.data.totalOrders).toBe(0);
      expect(body.data.totalRevenue).toBe(0);
    });
  });

  describe('error handling', () => {
    it('should return 500 on DynamoDB error', async () => {
      ddbMock.on(QueryCommand).rejects(new Error('DynamoDB service unavailable'));

      const result = await handler(mockEvent) as APIGatewayProxyStructuredResultV2;

      expect(result.statusCode).toBe(500);
      const body = parseBody(result);
      expect(body.success).toBe(false);
      expect(body.error).toBe('Error interno del servidor');
    });

    it('should not expose internal error details', async () => {
      ddbMock.on(QueryCommand).rejects(new Error('Connection timeout to DynamoDB endpoint'));

      const result = await handler(mockEvent) as APIGatewayProxyStructuredResultV2;

      expect(result.statusCode).toBe(500);
      const body = parseBody(result);
      expect(body.error).not.toContain('Connection timeout');
      expect(body.error).not.toContain('DynamoDB');
    });
  });

  describe('GSI2 query structure', () => {
    it('should query GSI2 with correct key condition', async () => {
      ddbMock.on(QueryCommand).resolves({ Items: [] });

      await handler(mockEvent);

      const calls = ddbMock.commandCalls(QueryCommand);
      expect(calls.length).toBe(1);

      const input = calls[0].args[0].input;

      expect(input.IndexName).toBe('GSI2');
      expect(input.KeyConditionExpression).toBe('GSI2PK = :pk');

      // Verify the date format is DATE#YYYY-MM-DD
      const pkValue = input.ExpressionAttributeValues![':pk'];
      expect(pkValue).toMatch(/^DATE#\d{4}-\d{2}-\d{2}$/);
    });
  });
});
