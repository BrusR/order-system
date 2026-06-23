import React from 'react';
import { DailyMetrics, OrderStatus } from '@/lib/api';
import { StatusBadge } from './StatusBadge';

interface MetricsDashboardProps {
  metrics: DailyMetrics;
}

const statusOrder: OrderStatus[] = ['pendiente', 'confirmado', 'en_camino', 'entregado'];

function formatCurrency(value: number): string {
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function MetricsDashboard({ metrics }: MetricsDashboardProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Total Pedidos Hoy */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
          Total Pedidos Hoy
        </h3>
        <p className="mt-2 text-4xl font-bold text-gray-900">
          {metrics.totalOrders}
        </p>
      </div>

      {/* Ingresos del Día */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
          Ingresos del Día
        </h3>
        <p className="mt-2 text-4xl font-bold text-green-600">
          {formatCurrency(metrics.totalRevenue)}
        </p>
      </div>

      {/* Pedidos por Estado */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
          Pedidos por Estado
        </h3>
        <ul className="mt-3 space-y-2">
          {statusOrder.map((status) => (
            <li key={status} className="flex items-center justify-between">
              <StatusBadge status={status} />
              <span className="text-lg font-semibold text-gray-700">
                {metrics.ordersByStatus[status] ?? 0}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
