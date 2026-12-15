import { Pool } from 'pg';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { crearApp } from '../app.js';
import { crearConsultorPool } from '../config/db.js';

const urlBasePrueba =
  process.env.DATABASE_URL_TEST ?? process.env.DATABASE_URL;

const SQL_ESQUEMA_PRUEBA = `
CREATE TABLE IF NOT EXISTS cooperativas (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  localidad VARCHAR(120) NOT NULL,
  contacto VARCHAR(160) NOT NULL,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS productos (
  id SERIAL PRIMARY KEY,
  cooperativa_id INTEGER NOT NULL REFERENCES cooperativas(id),
  nombre VARCHAR(140) NOT NULL,
  precio NUMERIC(12, 2) NOT NULL CHECK (precio > 0),
  stock INTEGER NOT NULL CHECK (stock >= 0),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pedidos (
  id SERIAL PRIMARY KEY,
  cooperativa_id INTEGER NOT NULL REFERENCES cooperativas(id),
  nombre_comprador VARCHAR(120) NOT NULL,
  contacto_comprador VARCHAR(160) NOT NULL,
  estado VARCHAR(20) NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente', 'confirmado', 'preparando', 'enviado', 'entregado', 'cancelado')),
  total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
  creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS detalle_pedido (
  id SERIAL PRIMARY KEY,
  pedido_id INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  producto_id INTEGER NOT NULL REFERENCES productos(id),
  cantidad INTEGER NOT NULL CHECK (cantidad > 0),
  precio_unitario NUMERIC(12, 2) NOT NULL CHECK (precio_unitario > 0),
  descuento NUMERIC(5, 4) NOT NULL DEFAULT 0 CHECK (descuento BETWEEN 0 AND 1),
  subtotal NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0)
);
`;

describe('POST /pedidos (integración con PostgreSQL)', () => {
  let pool: Pool;
  let app: ReturnType<typeof crearApp>;
  let cooperativaId: number;
  let productoConDescuentoId: number;
  let productoSinDescuentoId: number;

  beforeAll(async () => {
    if (!urlBasePrueba) {
      throw new Error(
        'Falta DATABASE_URL_TEST o DATABASE_URL para ejecutar los tests de integración de POST /pedidos.'
      );
    }
    pool = new Pool({ connectionString: urlBasePrueba });
    await pool.query(SQL_ESQUEMA_PRUEBA);
    app = crearApp(crearConsultorPool(pool));
  });

  beforeEach(async () => {
    await pool.query(
      'TRUNCATE detalle_pedido, pedidos, productos, cooperativas RESTART IDENTITY CASCADE;'
    );

    const coop = await pool.query<{ id: number }>(
      "INSERT INTO cooperativas (nombre, localidad, contacto) VALUES ('Cooperativa Valle Calchaquí', 'Cafayate', 'coop@ejemplo.com') RETURNING id;"
    );
    cooperativaId = coop.rows[0]!.id;

    const prod1 = await pool.query<{ id: number }>(
      "INSERT INTO productos (cooperativa_id, nombre, precio, stock, activo) VALUES ($1, 'Queso artesanal de cabra', 1500.00, 5, TRUE) RETURNING id;",
      [cooperativaId]
    );
    productoConDescuentoId = prod1.rows[0]!.id;

    const prod2 = await pool.query<{ id: number }>(
      "INSERT INTO productos (cooperativa_id, nombre, precio, stock, activo) VALUES ($1, 'Miel de montaña 500g', 800.00, 2, TRUE) RETURNING id;",
      [cooperativaId]
    );
    productoSinDescuentoId = prod2.rows[0]!.id;
  });

  afterAll(async () => {
    if (pool) {
      await pool.end();
    }
  });

  it('crea un pedido válido (201), descuenta stock y persiste subtotales y total calculados en el servidor', async () => {
    const respuesta = await request(app)
      .post('/pedidos')
      .send({
        cooperativaId,
        nombreComprador: 'Lucía Quispe',
        contactoComprador: 'lucia.quispe@ejemplo.com',
        items: [
          { productoId: productoConDescuentoId, cantidad: 2, descuento: 0.1 },
          { productoId: productoSinDescuentoId, cantidad: 2 },
        ],
      });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      cooperativaId,
      nombreComprador: 'Lucía Quispe',
      contactoComprador: 'lucia.quispe@ejemplo.com',
      estado: 'pendiente',
      total: 4300,
    });
    expect(respuesta.body.items).toHaveLength(2);
    expect(respuesta.body.items[0]).toMatchObject({
      productoId: productoConDescuentoId,
      cantidad: 2,
      precioUnitario: 1500,
      descuento: 0.1,
      subtotal: 2700,
    });

    const stockRestante = await pool.query<{ id: number; stock: number }>(
      'SELECT id, stock FROM productos ORDER BY id ASC;'
    );
    expect(stockRestante.rows).toEqual([
      { id: productoConDescuentoId, stock: 3 },
      { id: productoSinDescuentoId, stock: 0 },
    ]);
  });

  it('rechaza un pedido inválido (400) sin crear registros ni alterar el stock', async () => {
    const respuesta = await request(app)
      .post('/pedidos')
      .send({
        cooperativaId,
        nombreComprador: 'Lucía Quispe',
        contactoComprador: 'lucia.quispe@ejemplo.com',
        items: [{ productoId: productoConDescuentoId, cantidad: 0, descuento: 0.1 }],
      });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body).toEqual({ error: 'Cantidad inválida' });

    const pedidos = await pool.query<{ count: string }>(
      'SELECT COUNT(*)::text AS count FROM pedidos;'
    );
    expect(Number(pedidos.rows[0]?.count)).toBe(0);
  });

  it('rechaza por stock insuficiente (409) y revierte el descuento de stock de los demás ítems', async () => {
    const respuesta = await request(app)
      .post('/pedidos')
      .send({
        cooperativaId,
        nombreComprador: 'Lucía Quispe',
        contactoComprador: 'lucia.quispe@ejemplo.com',
        items: [
          { productoId: productoConDescuentoId, cantidad: 2 },
          { productoId: productoSinDescuentoId, cantidad: 3 },
        ],
      });

    expect(respuesta.status).toBe(409);
    expect(respuesta.body).toEqual({ error: 'Stock insuficiente' });

    const stockDespues = await pool.query<{ id: number; stock: number }>(
      'SELECT id, stock FROM productos ORDER BY id ASC;'
    );
    expect(stockDespues.rows).toEqual([
      { id: productoConDescuentoId, stock: 5 },
      { id: productoSinDescuentoId, stock: 2 },
    ]);
  });

  it('ante dos pedidos concurrentes por las últimas unidades, solo uno tiene éxito (201) y el otro falla (409)', async () => {
    const payload = {
      cooperativaId,
      nombreComprador: 'Comprador Concurrente',
      contactoComprador: 'concurrente@ejemplo.com',
      items: [{ productoId: productoSinDescuentoId, cantidad: 2 }],
    };

    const [r1, r2] = await Promise.all([
      request(app).post('/pedidos').send(payload),
      request(app).post('/pedidos').send(payload),
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const stockFinal = await pool.query<{ stock: number }>(
      'SELECT stock FROM productos WHERE id = $1;',
      [productoSinDescuentoId]
    );
    expect(stockFinal.rows[0]?.stock).toBe(0);
  });
});
