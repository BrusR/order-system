'use client';

import { useState } from 'react';
import { Order, OrderStatus, updateOrderStatus } from '@/lib/api';
import StatusBadge from '@/components/StatusBadge';

interface OrderDetailProps {
  order: Order;
  onStatusUpdate?: () => void;
}

const nextStatusMap: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  pendiente: { status: 'confirmado', label: 'Confirmar' },
  confirmado: { status: 'en_camino', label: 'En camino' },
  en_camino: { status: 'entregado', label: 'Entregar' },
};

export default function OrderDetail({ order, onStatusUpdate }: OrderDetailProps) {
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextAction = nextStatusMap[order.status];

  const handleStatusUpdate = async () => {
    if (!nextAction) return;

    setUpdating(true);
    setError(null);

    const response = await updateOrderStatus(order.id, nextAction.status);

    if (response.success) {
      onStatusUpdate?.();
    } else {
      setError(response.error || 'Error al actualizar el estado');
    }

    setUpdating(false);
  };

  return (
    <div className="space-y-6">
      {/* Order header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Pedido #{order.id}</h2>
          <StatusBadge status={order.status} />
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <dt className="text-sm font-medium text-gray-500">Cliente</dt>
            <dd className="mt-1 text-sm text-gray-900">{order.customerName}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Dirección de entrega</dt>
            <dd className="mt-1 text-sm text-gray-900">{order.deliveryAddress}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Total</dt>
            <dd className="mt-1 text-sm text-gray-900">${order.total.toFixed(2)}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Fecha de creación</dt>
            <dd className="mt-1 text-sm text-gray-900">
              {new Date(order.createdAt).toLocaleString()}
            </dd>
          </div>
        </dl>
      </div>

      {/* Items table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Items del pedido</h3>
        </div>
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Producto
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Cantidad
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Precio unitario
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Subtotal
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {order.items.map((item, index) => (
              <tr key={index}>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {item.productName}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                  {item.quantity}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                  ${item.unitPrice.toFixed(2)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                  ${(item.quantity * item.unitPrice).toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Status update section */}
      {nextAction && (
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-600">
              Actualizar estado del pedido
            </p>
            <button
              onClick={handleStatusUpdate}
              disabled={updating}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {updating ? 'Actualizando...' : nextAction.label}
            </button>
          </div>
          {error && (
            <p className="mt-2 text-sm text-red-600">{error}</p>
          )}
        </div>
      )}
    </div>
  );
}
