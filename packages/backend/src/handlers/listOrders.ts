import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { successResponse, errorResponse } from '../lib/response';
import { OrderSummary } from '../types/order';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME || 'OrdersTable';

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    // Query GSI1 with GSI1PK = "ALL_ORDERS", descending by GSI1SK, limit 50
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: {
          ':pk': 'ALL_ORDERS',
        },
        ScanIndexForward: false,
        Limit: 50,
      })
    );

    // Map results to OrderSummary
    const orders: OrderSummary[] = (result.Items || []).map((item) => ({
      id: item.id,
      customerName: item.customerName,
      status: item.status,
      total: item.total,
      createdAt: item.createdAt,
    }));

    return successResponse(orders);
  } catch (error) {
    console.error('Unexpected error:', error);
    return errorResponse('Error interno del servidor', 500);
  }
};
