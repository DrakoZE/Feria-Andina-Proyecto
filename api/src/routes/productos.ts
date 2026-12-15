import { Router } from 'express';
import type { ConsultorDb } from '../types/productos.js';
import { crearControladorProductos } from '../controllers/productos.js';

/**
 * Crea el router de /productos.
 */
export function crearRouterProductos(consultor: ConsultorDb): Router {
  const router = Router();
  const controlador = crearControladorProductos(consultor);

  router.get('/', controlador.obtenerProductos);

  return router;
}
