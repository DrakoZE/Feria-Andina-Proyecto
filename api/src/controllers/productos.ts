import type { NextFunction, Request, Response } from 'express';
import type { ConsultorDb } from '../types/productos.js';
import { validarConsultaProductos } from '../validations/productos.js';
import { listarProductosPorCooperativa } from '../services/productos.js';

/**
 * Crea el controlador de productos inyectando la fuente de datos.
 */
export function crearControladorProductos(consultor: ConsultorDb) {
  return {
    async obtenerProductos(
      req: Request,
      res: Response,
      next: NextFunction
    ): Promise<void> {
      try {
        const consulta = validarConsultaProductos(req.query);
        const respuesta = await listarProductosPorCooperativa(consulta, consultor);
        res.status(200).json(respuesta);
      } catch (err) {
        next(err);
      }
    },
  };
}
