import { Router } from 'express';
import type { ConsultorDb } from '../types/productos.js';
import { crearControladorPedidos } from '../controllers/pedidos.js';
import { limitarPedidosPorIp } from '../middlewares/limitadorPedidos.js';

/**
 * Crea el router de /pedidos.
 */
export function crearRouterPedidos(consultor: ConsultorDb): Router {
  const router = Router();
  const controlador = crearControladorPedidos(consultor);

  router.post('/', limitarPedidosPorIp, controlador.crearPedido);

  return router;
}
