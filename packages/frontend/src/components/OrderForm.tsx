'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createOrder, CreateOrderRequest, OrderItem } from '@/lib/api';

interface ItemFormData {
  productName: string;
  quantity: string;
  unitPrice: string;
}

interface FormErrors {
  customerName?: string;
  deliveryAddress?: string;
  items?: string;
  itemErrors?: Record<number, { productName?: string; quantity?: string; unitPrice?: string }>;
}

function validateForm(
  customerName: string,
  deliveryAddress: string,
  items: ItemFormData[]
): FormErrors {
  const errors: FormErrors = {};

  // customerName: non-empty, non-whitespace-only, max 200 chars
  if (!customerName || customerName.trim().length === 0) {
    errors.customerName = 'El nombre del cliente es obligatorio';
  } else if (customerName.length > 200) {
    errors.customerName = 'El nombre del cliente no puede exceder 200 caracteres';
  }

  // deliveryAddress: non-empty, non-whitespace-only, max 500 chars
  if (!deliveryAddress || deliveryAddress.trim().length === 0) {
    errors.deliveryAddress = 'La dirección de entrega es obligatoria';
  } else if (deliveryAddress.length > 500) {
    errors.deliveryAddress = 'La dirección no puede exceder 500 caracteres';
  }

  // items: at least 1, max 100
  if (items.length === 0) {
    errors.items = 'Debe agregar al menos un item';
  } else if (items.length > 100) {
    errors.items = 'No puede agregar más de 100 items';
  }

  // Validate each item
  const itemErrors: Record<number, { productName?: string; quantity?: string; unitPrice?: string }> = {};

  items.forEach((item, index) => {
    const errs: { productName?: string; quantity?: string; unitPrice?: string } = {};

    // productName: non-empty, max 200
    if (!item.productName || item.productName.trim().length === 0) {
      errs.productName = 'El nombre del producto es obligatorio';
    } else if (item.productName.length > 200) {
      errs.productName = 'Máximo 200 caracteres';
    }

    // quantity: integer 1-10000
    const qty = Number(item.quantity);
    if (!item.quantity || isNaN(qty)) {
      errs.quantity = 'Cantidad requerida';
    } else if (!Number.isInteger(qty)) {
      errs.quantity = 'Debe ser un número entero';
    } else if (qty < 1 || qty > 10000) {
      errs.quantity = 'Entre 1 y 10000';
    }

    // unitPrice: 0.00-999999.99
    const price = Number(item.unitPrice);
    if (item.unitPrice === '' || isNaN(price)) {
      errs.unitPrice = 'Precio requerido';
    } else if (price < 0 || price > 999999.99) {
      errs.unitPrice = 'Entre 0.00 y 999999.99';
    }

    if (Object.keys(errs).length > 0) {
      itemErrors[index] = errs;
    }
  });

  if (Object.keys(itemErrors).length > 0) {
    errors.itemErrors = itemErrors;
  }

  return errors;
}

function hasErrors(errors: FormErrors): boolean {
  return !!(
    errors.customerName ||
    errors.deliveryAddress ||
    errors.items ||
    (errors.itemErrors && Object.keys(errors.itemErrors).length > 0)
  );
}

export default function OrderForm() {
  const router = useRouter();

  const [customerName, setCustomerName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [items, setItems] = useState<ItemFormData[]>([
    { productName: '', quantity: '', unitPrice: '' },
  ]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addItem = () => {
    if (items.length >= 100) return;
    setItems([...items, { productName: '', quantity: '', unitPrice: '' }]);
  };

  const removeItem = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof ItemFormData, value: string) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    const validationErrors = validateForm(customerName, deliveryAddress, items);

    if (hasErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const orderItems: OrderItem[] = items.map((item) => ({
        productName: item.productName,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
      }));

      const request: CreateOrderRequest = {
        customerName,
        deliveryAddress,
        items: orderItems,
      };

      const response = await createOrder(request);

      if (response.success && response.data) {
        router.push(`/orders/${response.data.id}`);
      } else {
        setSubmitError(response.error || 'Error al crear el pedido');
      }
    } catch {
      setSubmitError('Error inesperado al crear el pedido');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Customer Name */}
      <div>
        <label htmlFor="customerName" className="block text-sm font-medium text-gray-700">
          Nombre del Cliente
        </label>
        <input
          id="customerName"
          type="text"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          maxLength={200}
          className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.customerName ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="Nombre del cliente"
        />
        {errors.customerName && (
          <p className="mt-1 text-sm text-red-600">{errors.customerName}</p>
        )}
      </div>

      {/* Delivery Address */}
      <div>
        <label htmlFor="deliveryAddress" className="block text-sm font-medium text-gray-700">
          Dirección de Entrega
        </label>
        <textarea
          id="deliveryAddress"
          value={deliveryAddress}
          onChange={(e) => setDeliveryAddress(e.target.value)}
          maxLength={500}
          rows={3}
          className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            errors.deliveryAddress ? 'border-red-500' : 'border-gray-300'
          }`}
          placeholder="Dirección de entrega"
        />
        {errors.deliveryAddress && (
          <p className="mt-1 text-sm text-red-600">{errors.deliveryAddress}</p>
        )}
      </div>

      {/* Items */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-gray-700">Items del Pedido</label>
          <button
            type="button"
            onClick={addItem}
            disabled={items.length >= 100}
            className="inline-flex items-center rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Agregar item
          </button>
        </div>
        {errors.items && (
          <p className="mb-2 text-sm text-red-600">{errors.items}</p>
        )}

        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={index} className="flex gap-3 items-start rounded-md border border-gray-200 p-3">
              <div className="flex-1">
                <input
                  type="text"
                  value={item.productName}
                  onChange={(e) => updateItem(index, 'productName', e.target.value)}
                  maxLength={200}
                  placeholder="Nombre del producto"
                  className={`block w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.itemErrors?.[index]?.productName ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.itemErrors?.[index]?.productName && (
                  <p className="mt-1 text-xs text-red-600">{errors.itemErrors[index].productName}</p>
                )}
              </div>

              <div className="w-28">
                <input
                  type="number"
                  value={item.quantity}
                  onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                  min={1}
                  max={10000}
                  step={1}
                  placeholder="Cantidad"
                  className={`block w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.itemErrors?.[index]?.quantity ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.itemErrors?.[index]?.quantity && (
                  <p className="mt-1 text-xs text-red-600">{errors.itemErrors[index].quantity}</p>
                )}
              </div>

              <div className="w-36">
                <input
                  type="number"
                  value={item.unitPrice}
                  onChange={(e) => updateItem(index, 'unitPrice', e.target.value)}
                  min={0}
                  max={999999.99}
                  step={0.01}
                  placeholder="Precio unitario"
                  className={`block w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.itemErrors?.[index]?.unitPrice ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.itemErrors?.[index]?.unitPrice && (
                  <p className="mt-1 text-xs text-red-600">{errors.itemErrors[index].unitPrice}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => removeItem(index)}
                disabled={items.length <= 1}
                className="mt-1 rounded-md p-2 text-red-600 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label={`Eliminar item ${index + 1}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Submit Error */}
      {submitError && (
        <div className="rounded-md bg-red-50 border border-red-200 p-4">
          <p className="text-sm text-red-700">{submitError}</p>
        </div>
      )}

      {/* Submit Button */}
      <div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Creando pedido...' : 'Crear Pedido'}
        </button>
      </div>
    </form>
  );
}
