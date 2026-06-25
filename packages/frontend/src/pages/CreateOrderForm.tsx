import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createOrder } from '../lib/orderApi';
import { ErrorMessage } from '../components/ErrorMessage';
import type { OrderItem } from '../types/order';

interface ItemFormData {
  description: string;
  quantity: string;
  unitPrice: string;
}

interface FormErrors {
  customerName?: string;
  deliveryAddress?: string;
  items?: string;
  itemErrors?: Record<number, { quantity?: string; unitPrice?: string }>;
}

function createEmptyItem(): ItemFormData {
  return { description: '', quantity: '', unitPrice: '' };
}

export function CreateOrderForm() {
  const navigate = useNavigate();

  const [customerName, setCustomerName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [items, setItems] = useState<ItemFormData[]>([createEmptyItem()]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function addItem() {
    setItems([...items, createEmptyItem()]);
  }

  function removeItem(index: number) {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  }

  function updateItem(index: number, field: keyof ItemFormData, value: string) {
    const updated = items.map((item, i) =>
      i === index ? { ...item, [field]: value } : item
    );
    setItems(updated);
  }

  function validate(): FormErrors {
    const newErrors: FormErrors = {};

    if (!customerName.trim()) {
      newErrors.customerName = 'El nombre del cliente es obligatorio';
    }

    if (!deliveryAddress.trim()) {
      newErrors.deliveryAddress = 'La dirección de entrega es obligatoria';
    }

    if (items.length === 0) {
      newErrors.items = 'Se requiere al menos un item';
    }

    const itemErrors: Record<number, { quantity?: string; unitPrice?: string }> = {};
    items.forEach((item, index) => {
      const errs: { quantity?: string; unitPrice?: string } = {};
      const qty = Number(item.quantity);
      const price = Number(item.unitPrice);

      if (!item.quantity || isNaN(qty) || qty <= 0) {
        errs.quantity = 'La cantidad debe ser mayor a 0';
      }

      if (item.unitPrice === '' || isNaN(price) || price < 0) {
        errs.unitPrice = 'El precio debe ser mayor o igual a 0';
      }

      if (Object.keys(errs).length > 0) {
        itemErrors[index] = errs;
      }
    });

    if (Object.keys(itemErrors).length > 0) {
      newErrors.itemErrors = itemErrors;
    }

    return newErrors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApiError('');

    const validationErrors = validate();
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const orderItems: OrderItem[] = items.map((item) => ({
      description: item.description,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
    }));

    setSubmitting(true);

    try {
      const newOrder = await createOrder({
        customerName: customerName.trim(),
        deliveryAddress: deliveryAddress.trim(),
        items: orderItems,
      });
      navigate(`/orders/${newOrder.id}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error al crear el pedido';
      setApiError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold mb-6">Nuevo Pedido</h1>

      {apiError && (
        <div className="mb-4">
          <ErrorMessage message={apiError} />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Customer Name */}
        <div>
          <label htmlFor="customerName" className="block text-sm font-medium text-gray-700 mb-1">
            Nombre del Cliente
          </label>
          <input
            id="customerName"
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className={`w-full rounded-md border px-3 py-2 text-sm ${
              errors.customerName ? 'border-red-500' : 'border-gray-300'
            } focus:outline-none focus:ring-2 focus:ring-blue-500`}
          />
          {errors.customerName && (
            <p className="mt-1 text-sm text-red-600">{errors.customerName}</p>
          )}
        </div>

        {/* Delivery Address */}
        <div>
          <label htmlFor="deliveryAddress" className="block text-sm font-medium text-gray-700 mb-1">
            Dirección de Entrega
          </label>
          <input
            id="deliveryAddress"
            type="text"
            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
            className={`w-full rounded-md border px-3 py-2 text-sm ${
              errors.deliveryAddress ? 'border-red-500' : 'border-gray-300'
            } focus:outline-none focus:ring-2 focus:ring-blue-500`}
          />
          {errors.deliveryAddress && (
            <p className="mt-1 text-sm text-red-600">{errors.deliveryAddress}</p>
          )}
        </div>

        {/* Items Section */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-gray-800">Items</h2>
            <button
              type="button"
              onClick={addItem}
              className="rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700"
            >
              Agregar Item
            </button>
          </div>

          {errors.items && (
            <p className="mb-2 text-sm text-red-600">{errors.items}</p>
          )}

          <div className="space-y-4">
            {items.map((item, index) => (
              <div
                key={index}
                className="rounded-lg border border-gray-200 bg-gray-50 p-4"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-gray-600">
                    Item {index + 1}
                  </span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="rounded-md p-1 text-red-500 hover:bg-red-100"
                      aria-label={`Eliminar item ${index + 1}`}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {/* Description */}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Descripción
                    </label>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(index, 'description', e.target.value)}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  {/* Quantity */}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Cantidad
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                      className={`w-full rounded-md border px-3 py-2 text-sm ${
                        errors.itemErrors?.[index]?.quantity ? 'border-red-500' : 'border-gray-300'
                      } focus:outline-none focus:ring-2 focus:ring-blue-500`}
                    />
                    {errors.itemErrors?.[index]?.quantity && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.itemErrors[index].quantity}
                      </p>
                    )}
                  </div>

                  {/* Unit Price */}
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Precio Unitario
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(index, 'unitPrice', e.target.value)}
                      className={`w-full rounded-md border px-3 py-2 text-sm ${
                        errors.itemErrors?.[index]?.unitPrice ? 'border-red-500' : 'border-gray-300'
                      } focus:outline-none focus:ring-2 focus:ring-blue-500`}
                    />
                    {errors.itemErrors?.[index]?.unitPrice && (
                      <p className="mt-1 text-xs text-red-600">
                        {errors.itemErrors[index].unitPrice}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex items-center gap-4 pt-4">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? 'Creando...' : 'Crear Pedido'}
          </button>
          <Link
            to="/orders"
            className="rounded-md px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-800"
          >
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  );
}
