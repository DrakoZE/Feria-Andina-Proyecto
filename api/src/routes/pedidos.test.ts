import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { crearRouterPedidos } from './pedidos.js';
import type { ConsultorDb } from '../types/productos.js';

describe('protección contra abuso de POST /pedidos', () => {
  it('limita a diez pedidos por minuto desde la misma IP', async () => {
    const consultor: ConsultorDb = {
      async query<Fila>() {
        return { rows: [] as Fila[] };
      },
    };
    const app = express();
    app.use(express.json());
    app.use('/pedidos', crearRouterPedidos(consultor));

    const respuestas = await Promise.all(
      Array.from({ length: 11 }, () => request(app).post('/pedidos').send({}))
    );

    expect(
      respuestas
        .slice(0, 10)
        .every((respuesta) => respuesta.status === 400)
    ).toBe(true);
    expect(respuestas[10]?.status).toBe(429);
    expect(respuestas[10]?.headers['retry-after']).toBe('60');
  });
});
