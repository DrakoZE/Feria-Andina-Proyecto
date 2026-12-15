import { render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { crearStore } from '../store';
import { Catalogo } from './Catalogo';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Catalogo', () => {
  it('muestra el estado de carga y luego renderiza los productos con TarjetaProducto', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        productos: [
          {
            id: 10,
            nombre: 'Queso artesanal de cabra',
            precio: 1500,
            stock: 12,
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
      </Provider>
    );

    expect(screen.getByRole('status')).toHaveTextContent('Cargando catálogo...');

    await waitFor(() => {
      expect(screen.getByRole('list')).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledWith('/productos?cooperativaId=1&pagina=1');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(
      screen.getByRole('article', { name: 'Queso artesanal de cabra' })
    ).toBeInTheDocument();
    expect(screen.getByText('Sin stock')).toBeInTheDocument();
  });

  it('muestra el mensaje de error cuando falla la carga del catálogo', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        error: 'El parámetro cooperativaId debe ser un entero positivo',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const store = crearStore();
    render(
      <Provider store={store}>
        <Catalogo cooperativaId={0} />
      </Provider>
    );

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent(
      'El parámetro cooperativaId debe ser un entero positivo'
    );
  });
});
