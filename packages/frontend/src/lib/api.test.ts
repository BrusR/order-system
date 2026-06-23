/**
 * Unit tests for the frontend API client
 */
import {
  createOrder,
  listOrders,
  getOrder,
  updateOrderStatus,
  getDailyMetrics,
  ApiResponse,
  Order,
  OrderSummary,
  DailyMetrics,
} from './api';

// Mock global fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

beforeEach(() => {
  mockFetch.mockReset();
});

describe('API Client', () => {
  describe('createOrder', () => {
    it('should POST to /orders and return created order on success', async () => {
      const mockOrder: Order = {
        id: '01ABC123',
        customerName: 'Juan Pérez',
        deliveryAddress: 'Calle 123',
        items: [{ productName: 'Pizza', quantity: 2, unitPrice: 12.5 }],
        status: 'pendiente',
        total: 25.0,
        createdAt: '2024-01-01T12:00:00.000Z',
      };

      mockFetch.mockResolvedValueOnce({
        json: async () => ({ success: true, data: mockOrder }),
      });

      const result = await createOrder({
        customerName: 'Juan Pérez',
        deliveryAddress: 'Calle 123',
        items: [{ productName: 'Pizza', quantity: 2, unitPrice: 12.5 }],
      });

      expect(result).toEqual({ success: true, data: mockOrder });
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/orders',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            customerName: 'Juan Pérez',
            deliveryAddress: 'Calle 123',
            items: [{ productName: 'Pizza', quantity: 2, unitPrice: 12.5 }],
          }),
        })
      );
    });

    it('should return error response on validation failure', async () => {
      mockFetch.mockResolvedValueOnce({
        json: async () => ({ success: false, error: 'Campos inválidos: customerName' }),
      });

      const result = await createOrder({
        customerName: '',
        deliveryAddress: 'Calle 123',
        items: [{ productName: 'Pizza', quantity: 2, unitPrice: 12.5 }],
      });

      expect(result).toEqual({ success: false, error: 'Campos inválidos: customerName' });
    });

    it('should handle network errors gracefully', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Failed to fetch'));

      const result = await createOrder({
        customerName: 'Juan',
        deliveryAddress: 'Calle 123',
        items: [{ productName: 'Pizza', quantity: 1, unitPrice: 10 }],
      });

      expect(result).toEqual({ success: false, error: 'Failed to fetch' });
    });
  });

  describe('listOrders', () => {
    it('should GET /orders and return order list', async () => {
      const mockOrders: OrderSummary[] = [
        { id: '01ABC', customerName: 'Juan', status: 'pendiente', total: 25.0, createdAt: '2024-01-01T12:00:00Z' },
        { id: '02DEF', customerName: 'María', status: 'confirmado', total: 30.0, createdAt: '2024-01-01T11:00:00Z' },
      ];

      mockFetch.mockResolvedValueOnce({
        json: async () => ({ success: true, data: mockOrders }),
      });

      const result = await listOrders();

      expect(result).toEqual({ success: true, data: mockOrders });
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/orders',
        expect.objectContaining({ method: 'GET' })
      );
    });

    it('should return empty array when no orders exist', async () => {
      mockFetch.mockResolvedValueOnce({
        json: async () => ({ success: true, data: [] }),
      });

      const result = await listOrders();

      expect(result).toEqual({ success: true, data: [] });
    });
  });

  describe('getOrder', () => {
    it('should GET /orders/:id and return full order', async () => {
      const mockOrder: Order = {
        id: '01ABC123',
        customerName: 'Juan Pérez',
        deliveryAddress: 'Calle 123',
        items: [{ productName: 'Pizza', quantity: 2, unitPrice: 12.5 }],
        status: 'pendiente',
        total: 25.0,
        createdAt: '2024-01-01T12:00:00.000Z',
      };

      mockFetch.mockResolvedValueOnce({
        json: async () => ({ success: true, data: mockOrder }),
      });

      const result = await getOrder('01ABC123');

      expect(result).toEqual({ success: true, data: mockOrder });
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/orders/01ABC123',
        expect.objectContaining({ method: 'GET' })
      );
    });

    it('should return 404 error for non-existent order', async () => {
      mockFetch.mockResolvedValueOnce({
        json: async () => ({ success: false, error: 'Pedido NO_EXIST no encontrado' }),
      });

      const result = await getOrder('NO_EXIST');

      expect(result).toEqual({ success: false, error: 'Pedido NO_EXIST no encontrado' });
    });

    it('should encode special characters in order ID', async () => {
      mockFetch.mockResolvedValueOnce({
        json: async () => ({ success: false, error: 'Formato inválido' }),
      });

      await getOrder('id/with/slashes');

      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/orders/id%2Fwith%2Fslashes',
        expect.anything()
      );
    });
  });

  describe('updateOrderStatus', () => {
    it('should PATCH /orders/:id/status with new status', async () => {
      mockFetch.mockResolvedValueOnce({
        json: async () => ({ success: true, data: { id: '01ABC', status: 'confirmado' } }),
      });

      const result = await updateOrderStatus('01ABC', 'confirmado');

      expect(result).toEqual({ success: true, data: { id: '01ABC', status: 'confirmado' } });
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/orders/01ABC/status',
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ status: 'confirmado' }),
        })
      );
    });

    it('should return error for invalid transition', async () => {
      mockFetch.mockResolvedValueOnce({
        json: async () => ({
          success: false,
          error: 'Transición inválida: pendiente → entregado. Estado siguiente válido: confirmado',
        }),
      });

      const result = await updateOrderStatus('01ABC', 'entregado');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toContain('Transición inválida');
      }
    });
  });

  describe('getDailyMetrics', () => {
    it('should GET /metrics/daily and return metrics', async () => {
      const mockMetrics: DailyMetrics = {
        totalOrders: 5,
        ordersByStatus: { pendiente: 2, confirmado: 1, en_camino: 1, entregado: 1 },
        totalRevenue: 150.5,
      };

      mockFetch.mockResolvedValueOnce({
        json: async () => ({ success: true, data: mockMetrics }),
      });

      const result = await getDailyMetrics();

      expect(result).toEqual({ success: true, data: mockMetrics });
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:3001/metrics/daily',
        expect.objectContaining({ method: 'GET' })
      );
    });

    it('should return zeros when no orders today', async () => {
      const emptyMetrics: DailyMetrics = {
        totalOrders: 0,
        ordersByStatus: { pendiente: 0, confirmado: 0, en_camino: 0, entregado: 0 },
        totalRevenue: 0,
      };

      mockFetch.mockResolvedValueOnce({
        json: async () => ({ success: true, data: emptyMetrics }),
      });

      const result = await getDailyMetrics();

      expect(result).toEqual({ success: true, data: emptyMetrics });
    });
  });

  describe('error handling', () => {
    it('should handle non-Error thrown values', async () => {
      mockFetch.mockRejectedValueOnce('something went wrong');

      const result = await listOrders();

      expect(result).toEqual({ success: false, error: 'Error de conexión con el servidor' });
    });

    it('should handle missing error field in response', async () => {
      mockFetch.mockResolvedValueOnce({
        json: async () => ({ success: false }),
      });

      const result = await listOrders();

      expect(result).toEqual({ success: false, error: 'Error desconocido' });
    });
  });
});
