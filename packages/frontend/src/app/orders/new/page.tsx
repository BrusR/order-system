'use client';

import OrderForm from '@/components/OrderForm';

export default function NewOrderPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Nuevo Pedido</h1>
      <OrderForm />
    </div>
  );
}
