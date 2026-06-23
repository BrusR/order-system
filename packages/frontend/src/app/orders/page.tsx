'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { listOrders, OrderSummary } from '@/lib/api';
import { OrderList } from '@/components/OrderList';

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchOrders() {
      setLoading(true);
      setError(null);

      const result = await listOrders();

      if (result.success) {
        setOrders(result.data);
      } else {
        setError(result.error);
      }

      setLoading(false);
    }

    fetchOrders();
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Pedidos</h1>
        <Link
          href="/orders/new"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          Nuevo Pedido
        </Link>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <span className="ml-3 text-gray-600">Cargando pedidos...</span>
        </div>
      )}

      {error && (
        <div className="rounded-md bg-red-50 border border-red-200 p-4">
          <p className="text-sm text-red-700">
            Error al cargar los pedidos: {error}
          </p>
        </div>
      )}

      {!loading && !error && orders.length === 0 && (
        <div className="rounded-md bg-gray-50 border border-gray-200 p-8 text-center">
          <p className="text-gray-500">No hay pedidos registrados.</p>
          <Link
            href="/orders/new"
            className="mt-3 inline-block text-sm font-medium text-blue-600 hover:text-blue-500"
          >
            Crear el primer pedido
          </Link>
        </div>
      )}

      {!loading && !error && orders.length > 0 && (
        <OrderList orders={orders} />
      )}
    </div>
  );
}
