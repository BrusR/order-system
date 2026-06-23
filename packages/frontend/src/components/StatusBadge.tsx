import { OrderStatus } from '@/lib/api';

interface StatusBadgeProps {
  status: OrderStatus;
}

const statusConfig: Record<OrderStatus, { label: string; classes: string }> = {
  pendiente: {
    label: 'Pendiente',
    classes: 'bg-amber-100 text-amber-800',
  },
  confirmado: {
    label: 'Confirmado',
    classes: 'bg-blue-100 text-blue-800',
  },
  en_camino: {
    label: 'En camino',
    classes: 'bg-indigo-100 text-indigo-800',
  },
  entregado: {
    label: 'Entregado',
    classes: 'bg-green-100 text-green-800',
  },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${config.classes}`}
    >
      {config.label}
    </span>
  );
}
