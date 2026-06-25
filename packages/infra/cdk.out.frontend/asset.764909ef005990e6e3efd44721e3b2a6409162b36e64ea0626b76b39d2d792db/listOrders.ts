import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { ScanCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME } from '../lib/dynamodb';
import { successResponse, errorResponse } from '../lib/response';
import { ServiceUnavailableError } from '../lib/errors';

interface OrderSummary {
  id: string;
  customerName: string;
  status: string;
  deliveryAddress: string;
  createdAt: string;
}

export const handler = async (
  _event: APIGatewayProxyEventV2
): Promise<APIGatewayProxyResultV2> => {
  try {
    const result = await docClient.send(
      new ScanCommand({
        TableName: TABLE_NAME,
        Limit: 50,
      })
    );

    const items = result.Items || [];

    const orders: OrderSummary[] = items
      .map((item) => ({
        id: item.id as string,
        customerName: item.customerName as string,
        status: item.status as string,
        deliveryAddress: item.deliveryAddress as string,
        createdAt: item.createdAt as string,
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return successResponse(200, orders);
  } catch (error) {
    if (
      error instanceof Error &&
      (error.name === 'TimeoutError' ||
        error.name === 'ProvisionedThroughputExceededException' ||
        error.name === 'InternalServerError' ||
        error.name === 'ServiceUnavailable')
    ) {
      return errorResponse(503, 'El servicio no está disponible');
    }

    if (error instanceof ServiceUnavailableError) {
      return errorResponse(503, error.message);
    }

    console.error('Unexpected error:', error);
    return errorResponse(500, 'Error interno del servidor');
  }
};
