import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { OrderDetail } from './OrderDetail';
import type { Order, OrderStatus } from '../lib/api';

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: '01HX1234ABCD5678',
    customerName: 'Juan Pérez',
    deliveryAddress: 'Calle 123, Ciudad',
    items: [
      { productName: 'Pizza Margherita', quantity: 2, unitPrice: 12.5 },
      { productName: 'Coca-Cola', quantity: 3, unitPrice: 3.0 },
    ],
    status: 'pendiente' as OrderStatus,
    total: 34.0,
    createdAt: '2024-01-15T10:30:00Z',
    ...overrides,
  };
}

describe('OrderDetail', () => {
  it('displays order information', () => {
    const order = makeOrder();
    render(<OrderDetail order={order} />);

    expect(screen.getByText('01HX1234ABCD5678')).toBeInTheDocument();
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
    expect(screen.getByText('Calle 123, Ciudad')).toBeInTheDocument();
    expect(screen.getByText('$34.00')).toBeInTheDocument();
    expect(screen.getByText('Pendiente')).toBeInTheDocument();
  });

  it('renders items table with subtotals', () => {
    const order = makeOrder();
    render(<OrderDetail order={order} />);

    expect(screen.getByText('Pizza Margherita')).toBeInTheDocument();
    expect(screen.getByText('$25.00')).toBeInTheDocument(); // 2 × 12.5
    expect(screen.getByText('Coca-Cola')).toBeInTheDocument();
    expect(screen.getByText('$9.00')).toBeInTheDocument(); // 3 × 3.0
  });

  it('shows advance status button for pendiente', () => {
    const order = makeOrder({ status: 'pendiente' });
    const onStatusUpdate = jest.fn();
    render(<OrderDetail order={order} onStatusUpdate={onStatusUpdate} />);

    const button = screen.getByRole('button', { name: /avanzar estado/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent('Confirmar pedido');
  });

  it('shows advance status button for confirmado', () => {
    const order = makeOrder({ status: 'confirmado' });
    const onStatusUpdate = jest.fn();
    render(<OrderDetail order={order} onStatusUpdate={onStatusUpdate} />);

    const button = screen.getByRole('button', { name: /avanzar estado/i });
    expect(button).toHaveTextContent('Marcar en camino');
  });

  it('shows advance status button for en_camino', () => {
    const order = makeOrder({ status: 'en_camino' });
    const onStatusUpdate = jest.fn();
    render(<OrderDetail order={order} onStatusUpdate={onStatusUpdate} />);

    const button = screen.getByRole('button', { name: /avanzar estado/i });
    expect(button).toHaveTextContent('Marcar entregado');
  });

  it('hides advance status button for entregado', () => {
    const order = makeOrder({ status: 'entregado' });
    const onStatusUpdate = jest.fn();
    render(<OrderDetail order={order} onStatusUpdate={onStatusUpdate} />);

    expect(screen.queryByRole('button', { name: /avanzar estado/i })).not.toBeInTheDocument();
  });

  it('calls onStatusUpdate with next status when button clicked', () => {
    const order = makeOrder({ status: 'pendiente' });
    const onStatusUpdate = jest.fn();
    render(<OrderDetail order={order} onStatusUpdate={onStatusUpdate} />);

    fireEvent.click(screen.getByRole('button', { name: /avanzar estado/i }));
    expect(onStatusUpdate).toHaveBeenCalledWith('confirmado');
  });

  it('does not show button when onStatusUpdate is not provided', () => {
    const order = makeOrder({ status: 'pendiente' });
    render(<OrderDetail order={order} />);

    expect(screen.queryByRole('button', { name: /avanzar estado/i })).not.toBeInTheDocument();
  });
});
