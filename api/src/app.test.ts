import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { crearApp } from './app.js';
import type { ConsultorDb } from './types/productos.js';

describe('manejo de errores de entrada de la aplicación', () => {
  it('responde 400 cuando el JSON del pedido está malformado', async () => {
    const consultor: ConsultorDb = {
      async query<Fila>() {
        return { rows: [] as Fila[] };
      },
    };

    const respuesta = await request(crearApp(consultor))
      .post('/pedidos')
      .set('Content-Type', 'application/json')
      .send('{"items":');

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'Datos de entrada inválidos' });
  });
});
