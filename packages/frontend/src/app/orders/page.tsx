'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { listOrders, OrderSummary } from '@/lib/api';
import OrderList from '@/components/OrderList';

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchOrders() {
      setLoading(true);
      setError(null);

      const response = await listOrders();

      if (response.success && response.data) {
        setOrders(response.data);
      } else {
        setError(response.error || 'Error al cargar los pedidos');
      }

      setLoading(false);
    }

    fetchOrders();
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Pedidos</h1>
        <Link
          href="/orders/new"
          className="inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Nuevo Pedido
        </Link>
      </div>

      {loading && (
        <p className="text-center text-gray-500 py-8">Cargando...</p>
      )}

      {error && (
        <div className="rounded-md bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {!loading && !error && <OrderList orders={orders} />}
    </div>
  );
}
