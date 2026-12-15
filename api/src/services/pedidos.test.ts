import { describe, expect, it, vi } from 'vitest';
import { ErrorHttp, type ClienteDb, type ConsultorDb } from '../types/productos.js';
import {
  calcularSubtotalItem,
  calcularTotalPedido,
  crearPedido,
} from './pedidos.js';

type ManejadorConsulta = (
  sql: string,
  parametros: ReadonlyArray<string | number>
) => ReadonlyArray<Record<string, unknown>>;

function crearConsultorTransaccionalMock(manejador: ManejadorConsulta) {
  const comandos: string[] = [];
  const release = vi.fn();

  const cliente: ClienteDb = {
    async query<Fila>(
      sql: string,
      parametros: ReadonlyArray<string | number>
    ) {
      comandos.push(sql);
      if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
        return { rows: [] as Fila[] };
      }
      return { rows: manejador(sql, parametros) as Fila[] };
    },
    release,
  };

  const consultor: ConsultorDb = {
    async query<Fila>() {
      return { rows: [] as Fila[] };
    },
    async conectar() {
      return cliente;
    },
  };

  return { consultor, comandos, release };
}

describe('reglas de cálculo de descuentos y totales', () => {
  it('calcula el subtotal sin descuento (límite 0)', () => {
    expect(calcularSubtotalItem(2, 800, 0)).toBe(1600);
  });

  it('calcula el subtotal con descuento del 100% (límite 1)', () => {
    expect(calcularSubtotalItem(3, 1500, 1)).toBe(0);
  });

  it('redondea a 2 decimales y evita errores de coma flotante en subtotales y total', () => {
    const sub1 = calcularSubtotalItem(3, 333.33, 0.15);
    const sub2 = calcularSubtotalItem(1, 0.1, 0);
    const sub3 = calcularSubtotalItem(1, 0.2, 0);

    expect(sub1).toBe(849.99);
    expect(calcularTotalPedido([sub2, sub3])).toBe(0.3);
  });
});

describe('crearPedido - reglas de stock, dominio y transacción', () => {
  const entradaBase = {
    cooperativaId: 1,
    nombreComprador: 'Lucía Quispe',
    contactoComprador: 'lucia@ejemplo.com',
    items: [
      { productoId: 10, cantidad: 5, descuento: 0.1 },
      { productoId: 14, cantidad: 2, descuento: 0 },
    ],
  };

  it('permite comprar exactamente el stock disponible (cantidad === stock) y confirma la transacción', async () => {
    let detalleId = 1;
    const { consultor, comandos, release } = crearConsultorTransaccionalMock(
      (sql, params) => {
        if (sql.includes('FROM cooperativas')) return [{ id: 1 }];
        if (sql.includes('FROM productos') && params[0] === 10) {
          return [
            {
              id: 10,
              cooperativa_id: 1,
              nombre: 'Queso de cabra',
              precio: '1000.00',
              stock: 5,
              activo: true,
            },
          ];
        }
        if (sql.includes('FROM productos') && params[0] === 14) {
          return [
            {
              id: 14,
              cooperativa_id: 1,
              nombre: 'Miel 500g',
              precio: '500.00',
              stock: 2,
              activo: true,
            },
          ];
        }
        if (sql.includes('UPDATE productos')) {
          return [{ id: params[1] as number, stock: 0 }];
        }
        if (sql.includes('INSERT INTO pedidos')) {
          return [
            {
              id: 101,
              cooperativa_id: 1,
              nombre_comprador: 'Lucía Quispe',
              contacto_comprador: 'lucia@ejemplo.com',
              estado: 'pendiente',
              total: '5500.00',
              creado_en: '2026-12-15T10:00:00.000Z',
              actualizado_en: '2026-12-15T10:00:00.000Z',
            },
          ];
        }
        if (sql.includes('INSERT INTO detalle_pedido')) {
          return [{ id: detalleId++ }];
        }
        return [];
      }
    );

    const pedido = await crearPedido(entradaBase, consultor);

    expect(pedido.total).toBe(5500);
    expect(pedido.items[0]?.subtotal).toBe(4500);
    expect(pedido.items[1]?.subtotal).toBe(1000);
    expect(comandos[0]).toBe('BEGIN');
    expect(comandos[comandos.length - 1]).toBe('COMMIT');
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('lanza 409 Stock insuficiente y ejecuta ROLLBACK si excede stock por 1 unidad o stock es 0', async () => {
    const { consultor, comandos, release } = crearConsultorTransaccionalMock(
      (sql, params) => {
        if (sql.includes('FROM cooperativas')) return [{ id: 1 }];
        if (sql.includes('FROM productos')) {
          return [
            {
              id: params[0] as number,
              cooperativa_id: 1,
              nombre: 'Producto',
              precio: '500.00',
              stock: params[0] === 10 ? 5 : 0,
              activo: true,
            },
          ];
        }
        if (sql.includes('UPDATE productos') && params[1] === 10) {
          return [{ id: 10, stock: 0 }];
        }
        if (sql.includes('UPDATE productos') && params[1] === 14) {
          return [];
        }
        return [];
      }
    );

    await expect(crearPedido(entradaBase, consultor)).rejects.toThrowError(
      new ErrorHttp(409, 'Stock insuficiente')
    );
    expect(comandos).toContain('ROLLBACK');
    expect(comandos).not.toContain('COMMIT');
    expect(release).toHaveBeenCalledTimes(1);
  });

  it('lanza 404 Producto no encontrado si el producto está inactivo aunque tenga stock', async () => {
    const { consultor, comandos } = crearConsultorTransaccionalMock((sql) => {
      if (sql.includes('FROM cooperativas')) return [{ id: 1 }];
      if (sql.includes('FROM productos')) {
        return [
          {
            id: 10,
            cooperativa_id: 1,
            nombre: 'Inactivo',
            precio: '100.00',
            stock: 50,
            activo: false,
          },
        ];
      }
      return [];
    });

    await expect(crearPedido(entradaBase, consultor)).rejects.toThrowError(
      new ErrorHttp(404, 'Producto no encontrado')
    );
    expect(comandos).toContain('ROLLBACK');
  });

  it('lanza 400 si un producto pertenece a otra cooperativa', async () => {
    const { consultor, comandos } = crearConsultorTransaccionalMock((sql) => {
      if (sql.includes('FROM cooperativas')) return [{ id: 1 }];
      if (sql.includes('FROM productos')) {
        return [
          {
            id: 10,
            cooperativa_id: 99,
            nombre: 'Ajeno',
            precio: '100.00',
            stock: 10,
            activo: true,
          },
        ];
      }
      return [];
    });

    await expect(crearPedido(entradaBase, consultor)).rejects.toThrowError(
      new ErrorHttp(
        400,
        'Todos los productos deben pertenecer a la misma cooperativa'
      )
    );
    expect(comandos).toContain('ROLLBACK');
  });

  it('lanza 404 si la cooperativa no existe', async () => {
    const { consultor, comandos } = crearConsultorTransaccionalMock(() => []);

    await expect(crearPedido(entradaBase, consultor)).rejects.toThrowError(
      new ErrorHttp(404, 'Cooperativa no encontrada')
    );
    expect(comandos).toContain('ROLLBACK');
  });
});
