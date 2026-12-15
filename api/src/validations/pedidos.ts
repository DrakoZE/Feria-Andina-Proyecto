import { ErrorHttp } from '../types/productos.js';
import type {
  CrearPedidoEntrada,
  ItemPedidoEntrada,
} from '../types/pedidos.js';

const MAX_NOMBRE_COMPRADOR = 120;
const MAX_CONTACTO_COMPRADOR = 160;
const MAX_DECIMALES_DESCUENTO = 4;

function esObjetoPlano(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function validarEnteroPositivo(valor: unknown): number {
  if (typeof valor !== 'number' || !Number.isSafeInteger(valor) || valor <= 0) {
    throw new ErrorHttp(400, 'Datos de entrada inválidos');
  }
  return valor;
}

function validarTextoRequerido(valor: unknown, maxLongitud: number): string {
  if (typeof valor !== 'string') {
    throw new ErrorHttp(400, 'Datos de entrada inválidos');
  }
  const limpio = valor.trim();
  if (limpio.length === 0 || limpio.length > maxLongitud) {
    throw new ErrorHttp(400, 'Datos de entrada inválidos');
  }
  return limpio;
}

function validarItem(
  item: unknown,
  productosVistos: Set<number>
): ItemPedidoEntrada {
  if (!esObjetoPlano(item)) {
    throw new ErrorHttp(400, 'Datos de entrada inválidos');
  }

  const productoId = validarEnteroPositivo(item.productoId);
  if (productosVistos.has(productoId)) {
    throw new ErrorHttp(400, 'Datos de entrada inválidos');
  }
  productosVistos.add(productoId);

  if (
    typeof item.cantidad !== 'number' ||
    !Number.isSafeInteger(item.cantidad) ||
    item.cantidad <= 0
  ) {
    throw new ErrorHttp(400, 'Cantidad inválida');
  }

  const descuento = item.descuento === undefined ? 0 : item.descuento;
  if (
    typeof descuento !== 'number' ||
    !Number.isFinite(descuento) ||
    descuento < 0 ||
    descuento > 1 ||
    !Number.isInteger(descuento * 10 ** MAX_DECIMALES_DESCUENTO)
  ) {
    throw new ErrorHttp(400, 'Descuento inválido');
  }

  return {
    productoId,
    cantidad: item.cantidad,
    descuento,
  };
}

/**
 * Valida el cuerpo de POST /pedidos antes de consultar la base de datos.
 */
export function validarCrearPedido(body: unknown): CrearPedidoEntrada {
  if (!esObjetoPlano(body)) {
    throw new ErrorHttp(400, 'Datos de entrada inválidos');
  }

  const cooperativaId = validarEnteroPositivo(body.cooperativaId);
  const nombreComprador = validarTextoRequerido(
    body.nombreComprador,
    MAX_NOMBRE_COMPRADOR
  );
  const contactoComprador = validarTextoRequerido(
    body.contactoComprador,
    MAX_CONTACTO_COMPRADOR
  );

  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw new ErrorHttp(400, 'El pedido debe tener al menos un producto');
  }

  const productosVistos = new Set<number>();
  const items = body.items.map((item) => validarItem(item, productosVistos));

  return {
    cooperativaId,
    nombreComprador,
    contactoComprador,
    items,
  };
}
