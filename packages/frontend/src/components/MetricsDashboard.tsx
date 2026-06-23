'use client';

import { DailyMetrics, OrderStatus } from '@/lib/api';

interface MetricsDashboardProps {
  metrics: DailyMetrics;
}

const statusLabels: Record<OrderStatus, string> = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  en_camino: 'En camino',
  entregado: 'Entregado',
};

const statusColors: Record<OrderStatus, string> = {
  pendiente: 'bg-amber-100 text-amber-800',
  confirmado: 'bg-blue-100 text-blue-800',
  en_camino: 'bg-indigo-100 text-indigo-800',
  entregado: 'bg-green-100 text-green-800',
};

function formatCurrency(value: number): string {
  return value.toFixed(2);
}

export default function MetricsDashboard({ metrics }: MetricsDashboardProps) {
  const statuses: OrderStatus[] = ['pendiente', 'confirmado', 'en_camino', 'entregado'];

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {/* Total Orders */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h3 className="text-sm font-medium text-gray-500">Pedidos hoy</h3>
        <p className="mt-2 text-4xl font-bold text-gray-900">
          {metrics.totalOrders}
        </p>
      </div>

      {/* Orders by Status */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h3 className="text-sm font-medium text-gray-500">Por estado</h3>
        <ul className="mt-3 space-y-2">
          {statuses.map((status) => (
            <li key={status} className="flex items-center justify-between">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[status]}`}
              >
                {statusLabels[status]}
              </span>
              <span className="text-sm font-semibold text-gray-700">
                {metrics.ordersByStatus[status]}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Total Revenue */}
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h3 className="text-sm font-medium text-gray-500">Ingresos del día</h3>
        <p className="mt-2 text-4xl font-bold text-gray-900">
          ${formatCurrency(metrics.totalRevenue)}
        </p>
      </div>
    </div>
  );
}
