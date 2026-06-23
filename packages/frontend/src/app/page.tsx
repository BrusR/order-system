'use client';

import React, { useEffect, useState } from 'react';
import { getDailyMetrics, DailyMetrics } from '@/lib/api';
import { MetricsDashboard } from '@/components/MetricsDashboard';
import Link from 'next/link';

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DailyMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMetrics() {
      setLoading(true);
      setError(null);

      const response = await getDailyMetrics();

      if (response.success) {
        setMetrics(response.data);
      } else {
        setError(response.error);
      }

      setLoading(false);
    }

    fetchMetrics();
  }, []);

  return (
    <main className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">
          Dashboard de Pedidos
        </h1>

        {loading && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">Cargando métricas...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {metrics && <MetricsDashboard metrics={metrics} />}

        {/* Navigation Links */}
        <div className="mt-8 flex gap-4">
          <Link
            href="/orders"
            className="inline-flex items-center px-5 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Ver Pedidos
          </Link>
          <Link
            href="/orders/new"
            className="inline-flex items-center px-5 py-3 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors"
          >
            Nuevo Pedido
          </Link>
        </div>
      </div>
    </main>
  );
}
