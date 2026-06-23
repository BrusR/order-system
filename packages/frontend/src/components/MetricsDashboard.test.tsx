import React from 'react';
import { render, screen } from '@testing-library/react';
import { MetricsDashboard } from './MetricsDashboard';
import { DailyMetrics } from '@/lib/api';

describe('MetricsDashboard', () => {
  const sampleMetrics: DailyMetrics = {
    totalOrders: 15,
    ordersByStatus: {
      pendiente: 5,
      confirmado: 4,
      en_camino: 3,
      entregado: 3,
    },
    totalRevenue: 1234.56,
  };

  it('displays total orders count', () => {
    render(<MetricsDashboard metrics={sampleMetrics} />);
    expect(screen.getByText('15')).toBeTruthy();
  });

  it('displays the "Total Pedidos Hoy" heading', () => {
    render(<MetricsDashboard metrics={sampleMetrics} />);
    expect(screen.getByText('Total Pedidos Hoy')).toBeTruthy();
  });

  it('displays total revenue formatted as currency', () => {
    render(<MetricsDashboard metrics={sampleMetrics} />);
    expect(screen.getByText('$1,234.56')).toBeTruthy();
  });

  it('displays the "Ingresos del Día" heading', () => {
    render(<MetricsDashboard metrics={sampleMetrics} />);
    expect(screen.getByText('Ingresos del Día')).toBeTruthy();
  });

  it('displays order counts for each status', () => {
    render(<MetricsDashboard metrics={sampleMetrics} />);
    expect(screen.getByText('5')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    // Both en_camino and entregado have 3
    const threes = screen.getAllByText('3');
    expect(threes.length).toBe(2);
  });

  it('displays status badges for all statuses', () => {
    render(<MetricsDashboard metrics={sampleMetrics} />);
    expect(screen.getByText('Pendiente')).toBeTruthy();
    expect(screen.getByText('Confirmado')).toBeTruthy();
    expect(screen.getByText('En camino')).toBeTruthy();
    expect(screen.getByText('Entregado')).toBeTruthy();
  });

  it('handles zero values correctly', () => {
    const zeroMetrics: DailyMetrics = {
      totalOrders: 0,
      ordersByStatus: {
        pendiente: 0,
        confirmado: 0,
        en_camino: 0,
        entregado: 0,
      },
      totalRevenue: 0,
    };

    render(<MetricsDashboard metrics={zeroMetrics} />);
    expect(screen.getByText('$0.00')).toBeTruthy();
  });

  it('formats large revenue values with commas', () => {
    const bigMetrics: DailyMetrics = {
      totalOrders: 100,
      ordersByStatus: {
        pendiente: 25,
        confirmado: 25,
        en_camino: 25,
        entregado: 25,
      },
      totalRevenue: 99999.99,
    };

    render(<MetricsDashboard metrics={bigMetrics} />);
    expect(screen.getByText('$99,999.99')).toBeTruthy();
  });
});
