import React from 'react';
import { render, screen } from '@testing-library/react';
import { OrderList } from './OrderList';
import { OrderSummary } from '@/lib/api';

// Mock next/link
jest.mock('next/link', () => {
  return ({ children, href, ...props }: { children: React.ReactNode; href: string; [key: string]: any }) => (
    <a href={href} {...props}>{children}</a>
  );
});

const mockOrders: OrderSummary[] = [
  {
    id: '01HXYZ1234567890ABCDEF',
    customerName: 'Juan Pérez',
    status: 'pendiente',
    total: 150.50,
    createdAt: '2024-01-15T10:30:00.000Z',
  },
  {
    id: '01HXYZ9876543210FEDCBA',
    customerName: 'María López',
    status: 'confirmado',
    total: 89.99,
    createdAt: '2024-01-15T09:00:00.000Z',
  },
  {
    id: '01HABCD',
    customerName: 'Carlos Gómez',
    status: 'entregado',
    total: 200.00,
    createdAt: '2024-01-14T14:00:00.000Z',
  },
];

describe('OrderList', () => {
  it('renders table headers correctly', () => {
    render(<OrderList orders={mockOrders} />);
    expect(screen.getByText('ID')).toBeTruthy();
    expect(screen.getByText('Cliente')).toBeTruthy();
    expect(screen.getByText('Estado')).toBeTruthy();
    expect(screen.getByText('Total')).toBeTruthy();
    expect(screen.getByText('Fecha')).toBeTruthy();
  });

  it('renders order rows with customer names', () => {
    render(<OrderList orders={mockOrders} />);
    expect(screen.getByText('Juan Pérez')).toBeTruthy();
    expect(screen.getByText('María López')).toBeTruthy();
    expect(screen.getByText('Carlos Gómez')).toBeTruthy();
  });

  it('renders totals formatted as currency', () => {
    render(<OrderList orders={mockOrders} />);
    expect(screen.getByText('$150.50')).toBeTruthy();
    expect(screen.getByText('$89.99')).toBeTruthy();
    expect(screen.getByText('$200.00')).toBeTruthy();
  });

  it('renders status badges for each order', () => {
    render(<OrderList orders={mockOrders} />);
    expect(screen.getByText('Pendiente')).toBeTruthy();
    expect(screen.getByText('Confirmado')).toBeTruthy();
    expect(screen.getByText('Entregado')).toBeTruthy();
  });

  it('truncates long IDs and links to order detail page', () => {
    render(<OrderList orders={mockOrders} />);
    // Long ID gets truncated to 8 chars + ellipsis
    const link = screen.getByText('01HXYZ12…');
    const anchor = link.closest('a');
    expect(anchor).not.toBeNull();
    expect(anchor!.getAttribute('href')).toBe('/orders/01HXYZ1234567890ABCDEF');
  });

  it('does not truncate short IDs', () => {
    render(<OrderList orders={mockOrders} />);
    // Short ID (<=8 chars) is displayed in full
    expect(screen.getByText('01HABCD')).toBeTruthy();
  });

  it('renders an empty table body when no orders', () => {
    const { container } = render(<OrderList orders={[]} />);
    const tbody = container.querySelector('tbody');
    expect(tbody?.children.length).toBe(0);
  });
});
