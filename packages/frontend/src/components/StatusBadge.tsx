import React from 'react';

export type OrderStatus = 'pendiente' | 'confirmado' | 'en_camino' | 'entregado';

interface StatusBadgeProps {
  status: OrderStatus;
}

const statusConfig: Record<OrderStatus, { label: string; classes: string }> = {
  pendiente: {
    label: 'Pendiente',
    classes: 'bg-yellow-100 text-yellow-800',
  },
  confirmado: {
    label: 'Confirmado',
    classes: 'bg-blue-100 text-blue-800',
  },
  en_camino: {
    label: 'En camino',
    classes: 'bg-purple-100 text-purple-800',
  },
  entregado: {
    label: 'Entregado',
    classes: 'bg-green-100 text-green-800',
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-sm font-medium ${config.classes}`}
    >
      {config.label}
    </span>
  );
}
