import type { NextFunction, Request, Response } from 'express';
import { ErrorHttp } from '../types/productos.js';

/**
 * Traduce errores de dominio a respuestas JSON y evita filtrar detalles internos.
 */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (
    err instanceof SyntaxError &&
    'type' in err &&
    err.type === 'entity.parse.failed'
  ) {
    res.status(400).json({ error: 'Datos de entrada inválidos' });
    return;
  }

  if (err instanceof ErrorHttp) {
    res.status(err.status).json({ error: err.message });
    return;
  }

  res.status(500).json({ error: 'Error interno del servidor' });
}
