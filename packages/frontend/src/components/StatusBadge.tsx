import { OrderStatus } from '../types/order';

interface StatusBadgeProps {
  status: OrderStatus;
}

const STATUS_CONFIG: Record<OrderStatus, { label: string; classes: string }> = {
  pendiente: {
    label: 'Pendiente',
    classes: 'bg-yellow-100 text-yellow-800',
  },
  confirmado: {
    label: 'Confirmado',
    classes: 'bg-blue-100 text-blue-800',
  },
  en_camino: {
    label: 'En Camino',
    classes: 'bg-orange-100 text-orange-800',
  },
  entregado: {
    label: 'Entregado',
    classes: 'bg-green-100 text-green-800',
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${config.classes}`}
    >
      {config.label}
    </span>
  );
}
