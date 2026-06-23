import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { OrderForm } from './OrderForm';

describe('OrderForm', () => {
  const mockOnSubmit = jest.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    mockOnSubmit.mockClear();
  });

  it('renders all form fields', () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    expect(screen.getByLabelText('Nombre del cliente')).toBeTruthy();
    expect(screen.getByLabelText('Dirección de entrega')).toBeTruthy();
    expect(screen.getByText('Items del pedido')).toBeTruthy();
    expect(screen.getByText('Crear Pedido')).toBeTruthy();
  });

  it('starts with one empty item', () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    expect(screen.getByText('Item 1')).toBeTruthy();
    expect(screen.getByLabelText('Producto')).toBeTruthy();
  });

  it('shows validation errors when submitting empty form', async () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    fireEvent.click(screen.getByText('Crear Pedido'));

    await waitFor(() => {
      expect(screen.getByText('El nombre del cliente es requerido')).toBeTruthy();
      expect(screen.getByText('La dirección de entrega es requerida')).toBeTruthy();
      expect(screen.getByText('El nombre del producto es requerido')).toBeTruthy();
    });

    expect(mockOnSubmit).not.toHaveBeenCalled();
  });

  it('validates customerName max length', async () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    const nameInput = screen.getByLabelText('Nombre del cliente');
    fireEvent.change(nameInput, { target: { value: 'a'.repeat(201) } });
    fireEvent.click(screen.getByText('Crear Pedido'));

    await waitFor(() => {
      expect(
        screen.getByText('El nombre del cliente no puede exceder 200 caracteres')
      ).toBeTruthy();
    });
  });

  it('validates deliveryAddress max length', async () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    const addressInput = screen.getByLabelText('Dirección de entrega');
    fireEvent.change(addressInput, { target: { value: 'a'.repeat(501) } });
    fireEvent.click(screen.getByText('Crear Pedido'));

    await waitFor(() => {
      expect(
        screen.getByText('La dirección no puede exceder 500 caracteres')
      ).toBeTruthy();
    });
  });

  it('rejects whitespace-only customerName', async () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    const nameInput = screen.getByLabelText('Nombre del cliente');
    fireEvent.change(nameInput, { target: { value: '   ' } });
    fireEvent.click(screen.getByText('Crear Pedido'));

    await waitFor(() => {
      expect(screen.getByText('El nombre del cliente es requerido')).toBeTruthy();
    });
  });

  it('rejects whitespace-only deliveryAddress', async () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    const addressInput = screen.getByLabelText('Dirección de entrega');
    fireEvent.change(addressInput, { target: { value: '   ' } });
    fireEvent.click(screen.getByText('Crear Pedido'));

    await waitFor(() => {
      expect(screen.getByText('La dirección de entrega es requerida')).toBeTruthy();
    });
  });

  it('adds a new item when clicking "Agregar item"', () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    fireEvent.click(screen.getByText('Agregar item'));

    expect(screen.getByText('Item 1')).toBeTruthy();
    expect(screen.getByText('Item 2')).toBeTruthy();
  });

  it('removes an item when clicking "Eliminar"', () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    // Add a second item
    fireEvent.click(screen.getByText('Agregar item'));
    expect(screen.getByText('Item 2')).toBeTruthy();

    // Remove the first one
    const removeButtons = screen.getAllByText('Eliminar');
    fireEvent.click(removeButtons[0]);

    expect(screen.queryByText('Item 2')).toBeNull();
  });

  it('does not show "Eliminar" button when only one item exists', () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    expect(screen.queryByText('Eliminar')).toBeNull();
  });

  it('validates item quantity range', async () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    const nameInput = screen.getByLabelText('Nombre del cliente');
    const addressInput = screen.getByLabelText('Dirección de entrega');
    const productInput = screen.getByLabelText('Producto');
    const quantityInput = screen.getByLabelText('Cantidad');

    fireEvent.change(nameInput, { target: { value: 'Test Client' } });
    fireEvent.change(addressInput, { target: { value: 'Test Address' } });
    fireEvent.change(productInput, { target: { value: 'Product' } });
    fireEvent.change(quantityInput, { target: { value: '0' } });

    fireEvent.click(screen.getByText('Crear Pedido'));

    await waitFor(() => {
      expect(
        screen.getByText('La cantidad debe ser un entero entre 1 y 10000')
      ).toBeTruthy();
    });
  });

  it('validates item unitPrice range', async () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    const nameInput = screen.getByLabelText('Nombre del cliente');
    const addressInput = screen.getByLabelText('Dirección de entrega');
    const productInput = screen.getByLabelText('Producto');
    const priceInput = screen.getByLabelText('Precio unitario');

    fireEvent.change(nameInput, { target: { value: 'Test Client' } });
    fireEvent.change(addressInput, { target: { value: 'Test Address' } });
    fireEvent.change(productInput, { target: { value: 'Product' } });
    fireEvent.change(priceInput, { target: { value: '-1' } });

    fireEvent.click(screen.getByText('Crear Pedido'));

    await waitFor(() => {
      expect(
        screen.getByText('El precio debe estar entre 0.00 y 999999.99')
      ).toBeTruthy();
    });
  });

  it('calls onSubmit with valid data', async () => {
    render(<OrderForm onSubmit={mockOnSubmit} />);

    const nameInput = screen.getByLabelText('Nombre del cliente');
    const addressInput = screen.getByLabelText('Dirección de entrega');
    const productInput = screen.getByLabelText('Producto');
    const quantityInput = screen.getByLabelText('Cantidad');
    const priceInput = screen.getByLabelText('Precio unitario');

    fireEvent.change(nameInput, { target: { value: 'Juan Pérez' } });
    fireEvent.change(addressInput, { target: { value: 'Calle 123' } });
    fireEvent.change(productInput, { target: { value: 'Pizza' } });
    fireEvent.change(quantityInput, { target: { value: '2' } });
    fireEvent.change(priceInput, { target: { value: '15.50' } });

    fireEvent.click(screen.getByText('Crear Pedido'));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith({
        customerName: 'Juan Pérez',
        deliveryAddress: 'Calle 123',
        items: [{ productName: 'Pizza', quantity: 2, unitPrice: 15.5 }],
      });
    });
  });

  it('disables submit button when isSubmitting is true', () => {
    render(<OrderForm onSubmit={mockOnSubmit} isSubmitting={true} />);

    const button = screen.getByText('Creando...') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });
});
