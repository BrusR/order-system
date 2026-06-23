'use client';

import React, { useState } from 'react';
import { CreateOrderRequest, OrderItem } from '@/lib/api';

interface OrderFormProps {
  onSubmit: (data: CreateOrderRequest) => Promise<void>;
  isSubmitting?: boolean;
}

interface ItemErrors {
  productName?: string;
  quantity?: string;
  unitPrice?: string;
}

interface FormErrors {
  customerName?: string;
  deliveryAddress?: string;
  items?: string;
  itemErrors?: ItemErrors[];
}

function createEmptyItem(): OrderItem {
  return { productName: '', quantity: 1, unitPrice: 0 };
}

function validateForm(
  customerName: string,
  deliveryAddress: string,
  items: OrderItem[]
): FormErrors {
  const errors: FormErrors = {};

  // customerName: required, max 200 chars, non-whitespace-only
  if (!customerName || customerName.trim().length === 0) {
    errors.customerName = 'El nombre del cliente es requerido';
  } else if (customerName.length > 200) {
    errors.customerName = 'El nombre del cliente no puede exceder 200 caracteres';
  }

  // deliveryAddress: required, max 500 chars, non-whitespace-only
  if (!deliveryAddress || deliveryAddress.trim().length === 0) {
    errors.deliveryAddress = 'La dirección de entrega es requerida';
  } else if (deliveryAddress.length > 500) {
    errors.deliveryAddress = 'La dirección no puede exceder 500 caracteres';
  }

  // items: min 1, max 100
  if (items.length === 0) {
    errors.items = 'Debe agregar al menos un item';
  } else if (items.length > 100) {
    errors.items = 'No puede agregar más de 100 items';
  }

  // Validate each item
  const itemErrors: ItemErrors[] = items.map((item) => {
    const ie: ItemErrors = {};

    if (!item.productName || item.productName.trim().length === 0) {
      ie.productName = 'El nombre del producto es requerido';
    } else if (item.productName.length > 200) {
      ie.productName = 'El nombre del producto no puede exceder 200 caracteres';
    }

    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10000) {
      ie.quantity = 'La cantidad debe ser un entero entre 1 y 10000';
    }

    if (item.unitPrice < 0 || item.unitPrice > 999999.99) {
      ie.unitPrice = 'El precio debe estar entre 0.00 y 999999.99';
    }

    return ie;
  });

  if (itemErrors.some((ie) => ie.productName || ie.quantity || ie.unitPrice)) {
    errors.itemErrors = itemErrors;
  }

  return errors;
}

function hasErrors(errors: FormErrors): boolean {
  return !!(
    errors.customerName ||
    errors.deliveryAddress ||
    errors.items ||
    errors.itemErrors
  );
}

export function OrderForm({ onSubmit, isSubmitting = false }: OrderFormProps) {
  const [customerName, setCustomerName] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [items, setItems] = useState<OrderItem[]>([createEmptyItem()]);
  const [errors, setErrors] = useState<FormErrors>({});

  const handleAddItem = () => {
    if (items.length < 100) {
      setItems([...items, createEmptyItem()]);
    }
  };

  const handleRemoveItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const handleItemChange = (
    index: number,
    field: keyof OrderItem,
    value: string
  ) => {
    const updated = [...items];
    if (field === 'quantity') {
      updated[index] = { ...updated[index], quantity: parseInt(value, 10) || 0 };
    } else if (field === 'unitPrice') {
      updated[index] = { ...updated[index], unitPrice: parseFloat(value) || 0 };
    } else {
      updated[index] = { ...updated[index], productName: value };
    }
    setItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationErrors = validateForm(customerName, deliveryAddress, items);
    setErrors(validationErrors);

    if (hasErrors(validationErrors)) {
      return;
    }

    await onSubmit({ customerName, deliveryAddress, items });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Customer Name */}
      <div>
        <label htmlFor="customerName" className="block text-sm font-medium text-gray-700">
          Nombre del cliente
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
          Dirección de entrega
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
          <h3 className="text-sm font-medium text-gray-700">Items del pedido</h3>
          <button
            type="button"
            onClick={handleAddItem}
            disabled={items.length >= 100}
            className="rounded-md bg-green-600 px-3 py-1 text-sm text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Agregar item
          </button>
        </div>

        {errors.items && (
          <p className="mb-2 text-sm text-red-600">{errors.items}</p>
        )}

        <div className="space-y-4">
          {items.map((item, index) => (
            <div
              key={index}
              className="rounded-md border border-gray-200 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-500">
                  Item {index + 1}
                </span>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(index)}
                    className="text-sm text-red-600 hover:text-red-800"
                  >
                    Eliminar
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {/* Product Name */}
                <div>
                  <label
                    htmlFor={`item-product-${index}`}
                    className="block text-xs text-gray-600"
                  >
                    Producto
                  </label>
                  <input
                    id={`item-product-${index}`}
                    type="text"
                    value={item.productName}
                    onChange={(e) =>
                      handleItemChange(index, 'productName', e.target.value)
                    }
                    maxLength={200}
                    className={`mt-1 block w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.itemErrors?.[index]?.productName
                        ? 'border-red-500'
                        : 'border-gray-300'
                    }`}
                    placeholder="Nombre del producto"
                  />
                  {errors.itemErrors?.[index]?.productName && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.itemErrors[index].productName}
                    </p>
                  )}
                </div>

                {/* Quantity */}
                <div>
                  <label
                    htmlFor={`item-quantity-${index}`}
                    className="block text-xs text-gray-600"
                  >
                    Cantidad
                  </label>
                  <input
                    id={`item-quantity-${index}`}
                    type="number"
                    value={item.quantity}
                    onChange={(e) =>
                      handleItemChange(index, 'quantity', e.target.value)
                    }
                    min={1}
                    max={10000}
                    step={1}
                    className={`mt-1 block w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.itemErrors?.[index]?.quantity
                        ? 'border-red-500'
                        : 'border-gray-300'
                    }`}
                  />
                  {errors.itemErrors?.[index]?.quantity && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.itemErrors[index].quantity}
                    </p>
                  )}
                </div>

                {/* Unit Price */}
                <div>
                  <label
                    htmlFor={`item-price-${index}`}
                    className="block text-xs text-gray-600"
                  >
                    Precio unitario
                  </label>
                  <input
                    id={`item-price-${index}`}
                    type="number"
                    value={item.unitPrice}
                    onChange={(e) =>
                      handleItemChange(index, 'unitPrice', e.target.value)
                    }
                    min={0}
                    max={999999.99}
                    step={0.01}
                    className={`mt-1 block w-full rounded-md border px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.itemErrors?.[index]?.unitPrice
                        ? 'border-red-500'
                        : 'border-gray-300'
                    }`}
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

      {/* Submit */}
      <div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-md bg-blue-600 px-4 py-2 text-white font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Creando...' : 'Crear Pedido'}
        </button>
      </div>
    </form>
  );
}
