import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { crearStore } from '../store';
import { Carrito } from './Carrito';
import { Catalogo } from './Catalogo';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Carrito', () => {
  it('muestra el estado vacío cuando no tiene productos', () => {
    const store = crearStore();

    render(
      <Provider store={store}>
        <Carrito />
      </Provider>
    );

    expect(
      screen.getByRole('complementary', { name: 'Carrito de compras' })
    ).toBeInTheDocument();
    expect(screen.getByText('Tu carrito está vacío.')).toBeInTheDocument();
  });

  it('permite agregar desde Catalogo, ajustar cantidades sin superar el stock, quitar y vaciar', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        productos: [
          {
            id: 10,
            nombre: 'Queso artesanal de cabra',
            precio: 1500,
            stock: 2,
          },
          {
            id: 14,
            nombre: 'Miel de montaña 500g',
            precio: 800,
            stock: 0,
          },
        ],
        pagina: 1,
        porPagina: 20,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const store = crearStore();
    render(
      <Provider store={store}>
        <Catalogo cooperativaId={1} />
        <Carrito />
      </Provider>
    );

    const botonesAgregar = await screen.findAllByRole('button', {
      name: 'Agregar al carrito',
    });
    expect(botonesAgregar).toHaveLength(2);
    expect(botonesAgregar[0]).toBeEnabled();
    expect(botonesAgregar[1]).toBeDisabled();

    fireEvent.click(botonesAgregar[0]!);
    expect(screen.getByText('Total: $1.500')).toBeInTheDocument();

    const botonAumentar = screen.getByRole('button', {
      name: 'Aumentar cantidad de Queso artesanal de cabra',
    });
    fireEvent.click(botonAumentar);
    expect(screen.getByText('Total: $3.000')).toBeInTheDocument();
    expect(botonAumentar).toBeDisabled();

    const botonDisminuir = screen.getByRole('button', {
      name: 'Disminuir cantidad de Queso artesanal de cabra',
    });
    fireEvent.click(botonDisminuir);
    expect(screen.getByText('Total: $1.500')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Quitar Queso artesanal de cabra del carrito',
      })
    );
    expect(screen.getByText('Tu carrito está vacío.')).toBeInTheDocument();

    fireEvent.click(botonesAgregar[0]!);
    expect(screen.getByText('Total: $1.500')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Vaciar carrito' }));
    expect(screen.getByText('Tu carrito está vacío.')).toBeInTheDocument();
  });
});
