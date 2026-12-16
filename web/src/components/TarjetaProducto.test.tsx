import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TarjetaProducto } from './TarjetaProducto';

describe('TarjetaProducto', () => {
    it('falla temporalmente para comprobar el CI', () => {
    expect(true).toBe(false);
  });
  it('muestra nombre, precio en pesos y stock cuando hay unidades disponibles', () => {
    render(
      <TarjetaProducto
        producto={{
          id: 10,
          nombre: 'Queso artesanal de cabra',
          precio: 1500,
          stock: 12,
        }}
      />
    );

    expect(
      screen.getByRole('article', { name: 'Queso artesanal de cabra' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Queso artesanal de cabra' })
    ).toBeInTheDocument();
    expect(screen.getByText('$1.500')).toBeInTheDocument();
    expect(screen.getByText('Stock: 12')).toBeInTheDocument();
    expect(screen.queryByText('Sin stock')).not.toBeInTheDocument();
  });

  it('muestra «Sin stock» cuando el stock es 0 y deshabilita el botón de agregar', () => {
    const onAgregar = vi.fn();

    render(
      <TarjetaProducto
        producto={{
          id: 14,
          nombre: 'Miel de montaña 500g',
          precio: 800.5,
          stock: 0,
        }}
        onAgregarAlCarrito={onAgregar}
      />
    );

    expect(
      screen.getByRole('heading', { name: 'Miel de montaña 500g' })
    ).toBeInTheDocument();
    expect(screen.getByText('$800,50')).toBeInTheDocument();
    expect(screen.getByText('Sin stock')).toBeInTheDocument();
    expect(screen.queryByText(/Stock:\s*0/i)).not.toBeInTheDocument();

    const boton = screen.getByRole('button', { name: 'Agregar al carrito' });
    expect(boton).toBeDisabled();
    fireEvent.click(boton);
    expect(onAgregar).not.toHaveBeenCalled();
  });

  it('invoca onAgregarAlCarrito cuando el producto tiene stock', () => {
    const producto = {
      id: 10,
      nombre: 'Queso artesanal de cabra',
      precio: 1500,
      stock: 12,
    };
    const onAgregar = vi.fn();

    render(
      <TarjetaProducto
        producto={producto}
        onAgregarAlCarrito={onAgregar}
      />
    );

    const boton = screen.getByRole('button', { name: 'Agregar al carrito' });
    expect(boton).toBeEnabled();
    fireEvent.click(boton);
    expect(onAgregar).toHaveBeenCalledWith(producto);
  });
});
