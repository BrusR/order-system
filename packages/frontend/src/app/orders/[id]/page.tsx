'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { OrderDetail } from '../../../components/OrderDetail';
import { getOrder, updateOrderStatus } from '../../../lib/api';
import type { Order, OrderStatus } from '../../../lib/api';

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (id) {
      fetchOrder(id);
    }
  }, [id]);

  async function fetchOrder(orderId: string) {
    setLoading(true);
    setError(null);

    const response = await getOrder(orderId);

    if (response.success) {
      setOrder(response.data);
    } else {
      setError(response.error);
    }

    setLoading(false);
  }

  async function handleStatusUpdate(newStatus: OrderStatus) {
    if (!id || updating) return;

    setUpdating(true);
    const response = await updateOrderStatus(id, newStatus);

    if (response.success) {
      await fetchOrder(id);
    } else {
      setError(response.error);
    }

    setUpdating(false);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="text-gray-500">Cargando pedido...</p>
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <div className="mb-4 rounded-md bg-red-50 p-4 text-red-700">
          {error}
        </div>
        <Link
          href="/orders"
          className="text-blue-600 hover:text-blue-800 hover:underline"
        >
          ← Volver a pedidos
        </Link>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="text-gray-500">Pedido no encontrado.</p>
        <Link
          href="/orders"
          className="text-blue-600 hover:text-blue-800 hover:underline"
        >
          ← Volver a pedidos
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Detalle del pedido</h1>
        <Link
          href="/orders"
          className="text-blue-600 hover:text-blue-800 hover:underline"
        >
          ← Volver a pedidos
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {updating && (
        <div className="mb-4 rounded-md bg-blue-50 p-4 text-blue-700">
          Actualizando estado...
        </div>
      )}

      <OrderDetail order={order} onStatusUpdate={handleStatusUpdate} />
    </div>
  );
}
