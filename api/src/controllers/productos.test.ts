import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { crearApp } from '../app.js';
import type { ConsultorDb } from '../types/productos.js';

function crearConsultorMock(filas: ReadonlyArray<Record<string, unknown>> = []) {
  const query = vi.fn(
    async (
      _sql: string,
      _parametros: ReadonlyArray<string | number>
    ): Promise<ReadonlyArray<Record<string, unknown>>> => filas
  );

  const consultor: ConsultorDb = {
    async query<Fila>(
      sql: string,
      parametros: ReadonlyArray<string | number>
    ) {
      const resultado = await query(sql, parametros);
      return { rows: resultado as Fila[] };
    },
  };
  return { consultor, query };
}

describe('GET /productos', () => {
  it('devuelve 200 con productos de la cooperativa en la página 1 por defecto y usa SQL parametrizado', async () => {
    const { consultor, query } = crearConsultorMock([
      { id: 10, nombre: 'Queso artesanal de cabra', precio: '1500.00', stock: 12 },
      { id: 14, nombre: 'Miel de montaña 500g', precio: '800.50', stock: 0 },
    ]);
    const app = crearApp(consultor);

    const respuesta = await request(app).get('/productos?cooperativaId=1');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      productos: [
        { id: 10, nombre: 'Queso artesanal de cabra', precio: 1500, stock: 12 },
        { id: 14, nombre: 'Miel de montaña 500g', precio: 800.5, stock: 0 },
      ],
      pagina: 1,
      porPagina: 20,
    });

    expect(query).toHaveBeenCalledTimes(1);
    const llamada = query.mock.calls[0];
    expect(llamada).toBeDefined();
    const [sql, parametros] = llamada!;
    expect(sql).toContain('SELECT id, nombre, precio, stock');
    expect(sql).not.toContain('SELECT *');
    expect(sql).toContain('$1');
    expect(sql).toContain('$2');
    expect(sql).toContain('$3');
    expect(parametros).toEqual([1, 20, 0]);
  });

  it('pagina de a 20 productos cuando se indica ?pagina=2', async () => {
    const { consultor, query } = crearConsultorMock([]);
    const app = crearApp(consultor);

    const respuesta = await request(app).get(
      '/productos?cooperativaId=3&pagina=2'
    );

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({
      productos: [],
      pagina: 2,
      porPagina: 20,
    });
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]?.[1]).toEqual([3, 20, 20]);
  });

  it('devuelve 400 con { error } cuando falta cooperativaId', async () => {
    const { consultor, query } = crearConsultorMock();
    const app = crearApp(consultor);

    const respuesta = await request(app).get('/productos');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({
      error: 'El parámetro cooperativaId debe ser un entero positivo',
    });
    expect(query).not.toHaveBeenCalled();
  });

  it.each(['abc', '0', '-5', '1.5', ''])(
    'devuelve 400 con { error } cuando cooperativaId es inválido (%s)',
    async (valorInvalido) => {
      const { consultor, query } = crearConsultorMock();
      const app = crearApp(consultor);

      const respuesta = await request(app).get(
        `/productos?cooperativaId=${encodeURIComponent(valorInvalido)}`
      );

      expect(respuesta.status).toBe(400);
      expect(respuesta.body).toEqual({
        error: 'El parámetro cooperativaId debe ser un entero positivo',
      });
      expect(query).not.toHaveBeenCalled();
    }
  );

  it.each(['0', '-1', 'dos', '2.5', ''])(
    'devuelve 400 con { error } cuando pagina es inválida (%s)',
    async (paginaInvalida) => {
      const { consultor, query } = crearConsultorMock();
      const app = crearApp(consultor);

      const respuesta = await request(app).get(
        `/productos?cooperativaId=1&pagina=${encodeURIComponent(paginaInvalida)}`
      );

      expect(respuesta.status).toBe(400);
      expect(respuesta.body).toEqual({
        error: 'El parámetro pagina debe ser un entero positivo',
      });
      expect(query).not.toHaveBeenCalled();
    }
  );
});
