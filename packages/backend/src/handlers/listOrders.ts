import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';
import type { OrderRecord, OrderSummary } from '../types/order';
import { successResponse, errorResponse } from '../lib/response';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME!;

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    const result = await docClient.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: { ':pk': 'ALL_ORDERS' },
        ScanIndexForward: false,
        Limit: 50,
      })
    );

    const orders: OrderSummary[] = (result.Items ?? []).map((item) => {
      const record = item as OrderRecord;
      return {
        id: record.id,
        customerName: record.customerName,
        status: record.status,
        total: record.total,
        createdAt: record.createdAt,
      };
    });

    return successResponse(orders);
  } catch (error) {
    console.error('Error listing orders:', error);
    return errorResponse('Error interno del servidor', 500);
  }
};
