'use client';

import React from 'react';
import { StatusBadge } from './StatusBadge';
import type { Order, OrderStatus } from '../lib/api';

interface OrderDetailProps {
  order: Order;
  onStatusUpdate?: (newStatus: OrderStatus) => void;
}

const nextStatusMap: Partial<Record<OrderStatus, OrderStatus>> = {
  pendiente: 'confirmado',
  confirmado: 'en_camino',
  en_camino: 'entregado',
};

const nextStatusLabel: Partial<Record<OrderStatus, string>> = {
  pendiente: 'Confirmar pedido',
  confirmado: 'Marcar en camino',
  en_camino: 'Marcar entregado',
};

export function OrderDetail({ order, onStatusUpdate }: OrderDetailProps) {
  const nextStatus = nextStatusMap[order.status];
  const buttonLabel = nextStatusLabel[order.status];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="text-sm text-gray-500">ID del pedido</p>
          <p className="font-mono text-sm">{order.id}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Estado</p>
          <StatusBadge status={order.status} />
        </div>
        <div>
          <p className="text-sm text-gray-500">Cliente</p>
          <p className="font-medium">{order.customerName}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Dirección de entrega</p>
          <p className="font-medium">{order.deliveryAddress}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Total</p>
          <p className="text-lg font-semibold">${order.total.toFixed(2)}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Fecha de creación</p>
          <p className="font-medium">
            {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-lg font-semibold">Items del pedido</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-sm font-medium text-gray-500">
                  Producto
                </th>
                <th className="px-4 py-2 text-right text-sm font-medium text-gray-500">
                  Cantidad
                </th>
                <th className="px-4 py-2 text-right text-sm font-medium text-gray-500">
                  Precio unitario
                </th>
                <th className="px-4 py-2 text-right text-sm font-medium text-gray-500">
                  Subtotal
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {order.items.map((item, index) => (
                <tr key={index}>
                  <td className="px-4 py-2 text-sm">{item.productName}</td>
                  <td className="px-4 py-2 text-right text-sm">
                    {item.quantity}
                  </td>
                  <td className="px-4 py-2 text-right text-sm">
                    ${item.unitPrice.toFixed(2)}
                  </td>
                  <td className="px-4 py-2 text-right text-sm font-medium">
                    ${(item.quantity * item.unitPrice).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {nextStatus && onStatusUpdate && (
        <div>
          <button
            onClick={() => onStatusUpdate(nextStatus)}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Avanzar estado: {buttonLabel}
          </button>
        </div>
      )}
    </div>
  );
}
