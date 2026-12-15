import { describe, expect, it } from 'vitest';
import { ErrorHttp } from '../types/productos.js';
import { validarCrearPedido } from './pedidos.js';

function crearPayloadBase() {
  return {
    cooperativaId: 1,
    nombreComprador: '  Lucía Quispe  ',
    contactoComprador: '  lucia.quispe@ejemplo.com  ',
    items: [
      { productoId: 10, cantidad: 2, descuento: 0.1 },
      { productoId: 14, cantidad: 1 },
    ],
  };
}

describe('validarCrearPedido', () => {
  it('valida y normaliza un pedido correcto con descuento opcional en 0 por defecto', () => {
    const resultado = validarCrearPedido(crearPayloadBase());

    expect(resultado).toEqual({
      cooperativaId: 1,
      nombreComprador: 'Lucía Quispe',
      contactoComprador: 'lucia.quispe@ejemplo.com',
      items: [
        { productoId: 10, cantidad: 2, descuento: 0.1 },
        { productoId: 14, cantidad: 1, descuento: 0 },
      ],
    });
  });

  it.each([0, 1])(
    'acepta los límites válidos de descuento (%s)',
    (descuentoLimite) => {
      const payload = {
        ...crearPayloadBase(),
        items: [{ productoId: 10, cantidad: 1, descuento: descuentoLimite }],
      };

      const resultado = validarCrearPedido(payload);
      expect(resultado.items[0]?.descuento).toBe(descuentoLimite);
    }
  );

  it('acepta un descuento con la precisión máxima de cuatro decimales', () => {
    const payload = {
      ...crearPayloadBase(),
      items: [{ productoId: 10, cantidad: 1, descuento: 0.1234 }],
    };

    const resultado = validarCrearPedido(payload);
    expect(resultado.items[0]?.descuento).toBe(0.1234);
  });

  it.each([
    -0.01,
    1.01,
    0.12345,
    0.00001,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    '0.1',
    null,
  ])(
    'rechaza con 400 Descuento inválido cuando descuento es %s',
    (descuentoInvalido) => {
      const payload = {
        ...crearPayloadBase(),
        items: [{ productoId: 10, cantidad: 1, descuento: descuentoInvalido }],
      };

      expect(() => validarCrearPedido(payload)).toThrowError(
        new ErrorHttp(400, 'Descuento inválido')
      );
    }
  );

  it.each([0, -1, 1.5, Number.NaN, '2', null])(
    'rechaza con 400 Cantidad inválida cuando cantidad es %s',
    (cantidadInvalida) => {
      const payload = {
        ...crearPayloadBase(),
        items: [{ productoId: 10, cantidad: cantidadInvalida }],
      };

      expect(() => validarCrearPedido(payload)).toThrowError(
        new ErrorHttp(400, 'Cantidad inválida')
      );
    }
  );

  it('rechaza con 400 Datos de entrada inválidos cuando productoId está repetido en items', () => {
    const payload = {
      ...crearPayloadBase(),
      items: [
        { productoId: 10, cantidad: 2 },
        { productoId: 10, cantidad: 3 },
      ],
    };

    expect(() => validarCrearPedido(payload)).toThrowError(
      new ErrorHttp(400, 'Datos de entrada inválidos')
    );
  });

  it.each([undefined, null, 'texto', []])(
    'rechaza con 400 El pedido debe tener al menos un producto si items es inválido (%s)',
    (itemsInvalidos) => {
      const payload = {
        ...crearPayloadBase(),
        items: itemsInvalidos,
      };

      expect(() => validarCrearPedido(payload)).toThrowError(
        new ErrorHttp(400, 'El pedido debe tener al menos un producto')
      );
    }
  );

  it.each([null, undefined, [], 'no-objeto'])(
    'rechaza con 400 Datos de entrada inválidos si el body no es un objeto (%s)',
    (bodyInvalido) => {
      expect(() => validarCrearPedido(bodyInvalido)).toThrowError(
        new ErrorHttp(400, 'Datos de entrada inválidos')
      );
    }
  );

  it('rechaza con 400 Datos de entrada inválidos si cooperativaId, nombreComprador o contactoComprador son inválidos', () => {
    expect(() =>
      validarCrearPedido({ ...crearPayloadBase(), cooperativaId: 0 })
    ).toThrowError(new ErrorHttp(400, 'Datos de entrada inválidos'));

    expect(() =>
      validarCrearPedido({ ...crearPayloadBase(), nombreComprador: '   ' })
    ).toThrowError(new ErrorHttp(400, 'Datos de entrada inválidos'));

    expect(() =>
      validarCrearPedido({
        ...crearPayloadBase(),
        contactoComprador: 'a'.repeat(161),
      })
    ).toThrowError(new ErrorHttp(400, 'Datos de entrada inválidos'));
  });
});
