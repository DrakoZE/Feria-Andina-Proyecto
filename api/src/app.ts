import express, { type Express } from 'express';
import { db } from './config/db.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { crearRouterProductos } from './routes/productos.js';
import { crearRouterPedidos } from './routes/pedidos.js';
import type { ConsultorDb } from './types/productos.js';

/**
 * Construye la aplicación Express con sus rutas y manejador de errores.
 */
export function crearApp(consultor: ConsultorDb = db): Express {
  const app = express();

  app.use(express.json());
  app.use('/productos', crearRouterProductos(consultor));
  app.use('/pedidos', crearRouterPedidos(consultor));
  app.use(errorHandler);

  return app;
}

export const app = crearApp();
