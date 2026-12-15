/**
 * Estados posibles de un pedido según el contrato de docs/api-pedidos.md.
 */
export type EstadoPedido =
  | 'pendiente'
  | 'confirmado'
  | 'preparando'
  | 'enviado'
  | 'entregado'
  | 'cancelado';

/**
 * Ítem validado dentro de la solicitud de creación de un pedido.
 */
export interface ItemPedidoEntrada {
  productoId: number;
  cantidad: number;
  descuento: number;
}

/**
 * Datos validados para crear un pedido en POST /pedidos.
 */
export interface CrearPedidoEntrada {
  cooperativaId: number;
  nombreComprador: string;
  contactoComprador: string;
  items: ItemPedidoEntrada[];
}

/**
 * Ítem persistido en detalle_pedido devuelto en la respuesta de POST /pedidos.
 */
export interface ItemPedidoCreado {
  id: number;
  productoId: number;
  nombreProducto: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  subtotal: number;
}

/**
 * Respuesta JSON de POST /pedidos (201 Created).
 */
export interface PedidoCreado {
  id: number;
  cooperativaId: number;
  nombreComprador: string;
  contactoComprador: string;
  estado: EstadoPedido;
  total: number;
  creadoEn: string;
  actualizadoEn: string;
  items: ItemPedidoCreado[];
}
