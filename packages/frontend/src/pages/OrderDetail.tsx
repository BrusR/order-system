import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getOrder, updateOrderStatus } from '../lib/orderApi';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorMessage } from '../components/ErrorMessage';
import type { OrderDetail as OrderDetailType } from '../types/order';

export function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<OrderDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const [advanceError, setAdvanceError] = useState<string | null>(null);

  const fetchOrder = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await getOrder(id);
      setOrder(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar el pedido');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handleAdvanceStatus = async () => {
    if (!id) return;
    try {
      setAdvancing(true);
      setAdvanceError(null);
      await updateOrderStatus(id);
      await fetchOrder();
    } catch (err) {
      setAdvanceError(err instanceof Error ? err.message : 'Error al avanzar el estado');
    } finally {
      setAdvancing(false);
    }
  };

  const formatDate = (iso: string) => {
    return new Date(iso).toLocaleString('es-AR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  };

  if (loading) {
    return <LoadingSpinner size="lg" />;
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={fetchOrder} />;
  }

  if (!order) {
    return <ErrorMessage message="Pedido no encontrado" />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold">Pedido #{order.id.slice(0, 8)}</h1>
          <StatusBadge status={order.status} />
        </div>
        <Link
          to="/orders"
          className="text-sm text-blue-600 hover:text-blue-800 hover:underline"
        >
          ← Volver a Pedidos
        </Link>
      </div>

      {/* Customer Info */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">Información del Cliente</h2>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-gray-500">Nombre</dt>
            <dd className="mt-1 text-gray-900">{order.customerName}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Dirección de entrega</dt>
            <dd className="mt-1 text-gray-900">{order.deliveryAddress}</dd>
          </div>
        </dl>
      </div>

      {/* Items Table */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">Items</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500">
                <th className="pb-3 font-medium">Descripción</th>
                <th className="pb-3 font-medium text-right">Cantidad</th>
                <th className="pb-3 font-medium text-right">Precio Unitario</th>
                <th className="pb-3 font-medium text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={index} className="border-b border-gray-100">
                  <td className="py-3 text-gray-900">{item.description}</td>
                  <td className="py-3 text-right text-gray-700">{item.quantity}</td>
                  <td className="py-3 text-right text-gray-700">
                    ${item.unitPrice.toFixed(2)}
                  </td>
                  <td className="py-3 text-right font-medium text-gray-900">
                    ${(item.quantity * item.unitPrice).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3} className="pt-4 text-right font-semibold text-gray-800">
                  Total
                </td>
                <td className="pt-4 text-right text-lg font-bold text-gray-900">
                  ${order.total.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Dates */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">Fechas</h2>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-gray-500">Creado</dt>
            <dd className="mt-1 text-gray-900">{formatDate(order.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Última actualización</dt>
            <dd className="mt-1 text-gray-900">{formatDate(order.updatedAt)}</dd>
          </div>
        </dl>
      </div>

      {/* Advance Status Button */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleAdvanceStatus}
          disabled={order.status === 'entregado' || advancing}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {advancing ? 'Avanzando...' : 'Avanzar Estado'}
        </button>
        {order.status === 'entregado' && (
          <span className="text-sm text-gray-500">El pedido ya fue entregado</span>
        )}
      </div>

      {/* Advance Error */}
      {advanceError && (
        <ErrorMessage message={advanceError} />
      )}
    </div>
  );
}
