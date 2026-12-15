import type { Application, NextFunction, Request, Response } from 'express';

const MAX_SOLICITUDES_POR_IP = 10;
const VENTANA_MS = 60_000;

interface VentanaSolicitudes {
  inicio: number;
  cantidad: number;
}

const solicitudesPorAplicacion = new WeakMap<
  Application,
  Map<string, VentanaSolicitudes>
>();

/**
 * Limita los pedidos por IP para reducir envíos automatizados y abuso del checkout.
 */
export function limitarPedidosPorIp(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const ahora = Date.now();
  let solicitudesPorIp = solicitudesPorAplicacion.get(req.app);
  if (!solicitudesPorIp) {
    solicitudesPorIp = new Map();
    solicitudesPorAplicacion.set(req.app, solicitudesPorIp);
  }

  for (const [ip, ventana] of solicitudesPorIp) {
    if (ahora - ventana.inicio >= VENTANA_MS) {
      solicitudesPorIp.delete(ip);
    }
  }

  const ip = req.ip ?? req.socket.remoteAddress ?? 'ip-desconocida';
  const ventana = solicitudesPorIp.get(ip);
  if (!ventana) {
    solicitudesPorIp.set(ip, { inicio: ahora, cantidad: 1 });
    next();
    return;
  }

  if (ventana.cantidad >= MAX_SOLICITUDES_POR_IP) {
    const segundosRestantes = Math.ceil(
      (VENTANA_MS - (ahora - ventana.inicio)) / 1000
    );
    res.setHeader('Retry-After', String(segundosRestantes));
    res.status(429).json({
      error: 'Demasiados pedidos desde esta conexión. Intentá de nuevo más tarde.',
    });
    return;
  }

  ventana.cantidad += 1;
  next();
}
