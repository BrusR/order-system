'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getDailyMetrics, DailyMetrics } from '@/lib/api';
import MetricsDashboard from '@/components/MetricsDashboard';

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DailyMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchMetrics() {
      setLoading(true);
      setError(null);

      const response = await getDailyMetrics();

      if (response.success && response.data) {
        setMetrics(response.data);
      } else {
        setError(response.error || 'No se pudieron cargar las métricas');
      }

      setLoading(false);
    }

    fetchMetrics();
  }, []);

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Panel de Control</h1>
        <nav className="flex gap-3">
          <Link
            href="/orders"
            className="rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
          >
            Ver pedidos
          </Link>
          <Link
            href="/orders/new"
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Nuevo pedido
          </Link>
        </nav>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <p className="text-gray-500">Cargando métricas...</p>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {!loading && !error && metrics && (
        <MetricsDashboard metrics={metrics} />
      )}
    </div>
  );
}
