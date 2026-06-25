import { useState, useEffect, useCallback } from 'react';
import { getDailyMetrics } from '../lib/orderApi';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorMessage } from '../components/ErrorMessage';
import { MetricsCard } from '../components/MetricsCard';
import type { DailyMetrics } from '../types/order';

export function Dashboard() {
  const [metrics, setMetrics] = useState<DailyMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getDailyMetrics();
      setMetrics(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al obtener métricas'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  if (loading) {
    return <LoadingSpinner size="lg" />;
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={fetchMetrics} />;
  }

  if (!metrics) {
    return null;
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-gray-900">
        Dashboard - Métricas del Día
      </h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <MetricsCard title="Total Pedidos" value={metrics.totalOrders} />
        <MetricsCard
          title="Ingresos Totales"
          value={`$${metrics.totalRevenue.toFixed(2)}`}
        />
        <MetricsCard title="Pendiente" value={metrics.byStatus.pendiente} />
        <MetricsCard title="Confirmado" value={metrics.byStatus.confirmado} />
        <MetricsCard title="En Camino" value={metrics.byStatus.en_camino} />
        <MetricsCard title="Entregado" value={metrics.byStatus.entregado} />
      </div>
    </div>
  );
}
