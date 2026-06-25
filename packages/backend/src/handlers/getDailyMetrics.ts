import { queryItems, GSI_NAME } from '../lib/dynamodb';
import { successResponse, errorResponse } from '../lib/response';
import { ServiceUnavailableError } from '../lib/errors';
import { OrderStatus } from '../types';

interface DailyMetrics {
  totalOrders: number;
  byStatus: {
    pendiente: number;
    confirmado: number;
    en_camino: number;
    entregado: number;
  };
  totalRevenue: number;
}

export const handler = async () => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const items = await queryItems({
      IndexName: GSI_NAME,
      KeyConditionExpression: 'createdDate = :date',
      ExpressionAttributeValues: { ':date': today },
    });

    const byStatus: DailyMetrics['byStatus'] = {
      pendiente: 0,
      confirmado: 0,
      en_camino: 0,
      entregado: 0,
    };

    let revenueSum = 0;

    for (const item of items) {
      const status = item.status as OrderStatus;
      if (status in byStatus) {
        byStatus[status]++;
      }
      revenueSum += (item.total as number) || 0;
    }

    const metrics: DailyMetrics = {
      totalOrders: items.length,
      byStatus,
      totalRevenue: Math.round(revenueSum * 100) / 100,
    };

    return successResponse(200, metrics);
  } catch (error) {
    if (error instanceof ServiceUnavailableError) {
      return errorResponse(503, error.message);
    }
    console.error('Unexpected error:', error);
    return errorResponse(503, 'Las métricas no están disponibles temporalmente');
  }
};
