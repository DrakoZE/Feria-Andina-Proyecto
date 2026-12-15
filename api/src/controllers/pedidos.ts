import type { NextFunction, Request, Response } from 'express';
import type { ConsultorDb } from '../types/productos.js';
import { validarCrearPedido } from '../validations/pedidos.js';
import { crearPedido as crearPedidoServicio } from '../services/pedidos.js';

/**
 * Crea el controlador de pedidos inyectando la fuente de datos.
 */
export function crearControladorPedidos(consultor: ConsultorDb) {
  return {
    async crearPedido(
      req: Request,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const entrada = validarCrearPedido(req.body);
        const pedido = await crearPedidoServicio(entrada, consultor);
        res.status(201).json(pedido);
      } catch (err) {
        next(err);
      }
    },
  };
}
