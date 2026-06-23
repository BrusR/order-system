import React from 'react';
import { render, screen } from '@testing-library/react';
import { StatusBadge, OrderStatus } from './StatusBadge';

describe('StatusBadge', () => {
  it('renders "Pendiente" with yellow styling', () => {
    const { container } = render(<StatusBadge status="pendiente" />);
    const badge = container.querySelector('span')!;
    expect(badge.textContent).toBe('Pendiente');
    expect(badge.className).toContain('bg-yellow-100');
    expect(badge.className).toContain('text-yellow-800');
  });

  it('renders "Confirmado" with blue styling', () => {
    const { container } = render(<StatusBadge status="confirmado" />);
    const badge = container.querySelector('span')!;
    expect(badge.textContent).toBe('Confirmado');
    expect(badge.className).toContain('bg-blue-100');
    expect(badge.className).toContain('text-blue-800');
  });

  it('renders "En camino" with purple styling', () => {
    const { container } = render(<StatusBadge status="en_camino" />);
    const badge = container.querySelector('span')!;
    expect(badge.textContent).toBe('En camino');
    expect(badge.className).toContain('bg-purple-100');
    expect(badge.className).toContain('text-purple-800');
  });

  it('renders "Entregado" with green styling', () => {
    const { container } = render(<StatusBadge status="entregado" />);
    const badge = container.querySelector('span')!;
    expect(badge.textContent).toBe('Entregado');
    expect(badge.className).toContain('bg-green-100');
    expect(badge.className).toContain('text-green-800');
  });

  it('applies common badge styling classes', () => {
    const { container } = render(<StatusBadge status="pendiente" />);
    const badge = container.querySelector('span')!;
    expect(badge.className).toContain('rounded-full');
    expect(badge.className).toContain('px-3');
    expect(badge.className).toContain('py-1');
    expect(badge.className).toContain('text-sm');
    expect(badge.className).toContain('font-medium');
  });

  it('renders all valid statuses without errors', () => {
    const statuses: OrderStatus[] = ['pendiente', 'confirmado', 'en_camino', 'entregado'];
    statuses.forEach((status) => {
      const { container } = render(<StatusBadge status={status} />);
      const badge = container.querySelector('span')!;
      expect(badge).toBeTruthy();
    });
  });
});
