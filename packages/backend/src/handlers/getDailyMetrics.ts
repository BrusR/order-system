import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { successResponse, errorResponse } from '../lib/response';
import { DailyMetrics, OrderStatus } from '../types/order';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME || 'OrdersTable';

export const handler = async (_event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    // Determine today's date in UTC (YYYY-MM-DD)
    const today = new Date().toISOString().split('T')[0];

    // Query GSI2 with GSI2PK = DATE#<today>
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI2',
        KeyConditionExpression: 'GSI2PK = :pk',
        ExpressionAttributeValues: {
          ':pk': `DATE#${today}`,
        },
      })
    );

    const items = result.Items || [];

    // Aggregate metrics
    const ordersByStatus: Record<OrderStatus, number> = {
      pendiente: 0,
      confirmado: 0,
      en_camino: 0,
      entregado: 0,
    };

    let totalRevenue = 0;

    for (const item of items) {
      const status = item.status as OrderStatus;
      if (status in ordersByStatus) {
        ordersByStatus[status]++;
      }
      totalRevenue += item.total || 0;
    }

    // Round totalRevenue to 2 decimal places
    totalRevenue = Math.round(totalRevenue * 100) / 100;

    const metrics: DailyMetrics = {
      totalOrders: items.length,
      ordersByStatus,
      totalRevenue,
    };

    return successResponse(metrics);
  } catch (error) {
    console.error('Unexpected error:', error);
    return errorResponse('Error interno del servidor', 500);
  }
};
