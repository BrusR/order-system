'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { OrderForm } from '@/components/OrderForm';
import { createOrder, CreateOrderRequest } from '@/lib/api';

export default function NewOrderPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (data: CreateOrderRequest) => {
    setIsSubmitting(true);
    setError(null);

    const result = await createOrder(data);

    if (result.success) {
      router.push(`/orders/${result.data.id}`);
    } else {
      setError(result.error);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6">
        <a
          href="/orders"
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          ← Volver a pedidos
        </a>
      </div>

      <h1 className="mb-6 text-2xl font-bold text-gray-900">Nuevo Pedido</h1>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 border border-red-200 p-4">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <OrderForm onSubmit={handleSubmit} isSubmitting={isSubmitting} />
    </div>
  );
}
