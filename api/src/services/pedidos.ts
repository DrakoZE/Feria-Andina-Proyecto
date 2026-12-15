import { ErrorHttp, type ClienteDb, type ConsultorDb } from '../types/productos.js';
import type {
  CrearPedidoEntrada,
  EstadoPedido,
  ItemPedidoCreado,
  PedidoCreado,
} from '../types/pedidos.js';

interface FilaCooperativaDb {
  id: number;
}

interface FilaProductoPedidoDb {
  id: number;
  cooperativa_id: number;
  nombre: string;
  precio: string | number;
  stock: number;
  activo: boolean;
}

interface FilaStockActualizadoDb {
  id: number;
  stock: number;
}

interface FilaPedidoInsertadoDb {
  id: number;
  cooperativa_id: number;
  nombre_comprador: string;
  contacto_comprador: string;
  estado: EstadoPedido;
  total: string | number;
  creado_en: Date | string;
  actualizado_en: Date | string;
}

interface FilaDetalleInsertadoDb {
  id: number;
}

interface ItemPedidoCalculado {
  productoId: number;
  nombreProducto: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  subtotal: number;
}

const SQL_VERIFICAR_COOPERATIVA = `
SELECT id
FROM cooperativas
WHERE id = $1;
`.trim();

const SQL_OBTENER_PRODUCTO_BLOQUEADO = `
SELECT id, cooperativa_id, nombre, precio, stock, activo
FROM productos
WHERE id = $1
FOR UPDATE;
`.trim();

const SQL_DESCONTAR_STOCK = `
UPDATE productos
SET stock = stock - $1
WHERE id = $2 AND stock >= $1
RETURNING id, stock;
`.trim();

const SQL_INSERTAR_PEDIDO = `
INSERT INTO pedidos (cooperativa_id, nombre_comprador, contacto_comprador, estado, total)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, cooperativa_id, nombre_comprador, contacto_comprador, estado, total, creado_en, actualizado_en;
`.trim();

const SQL_INSERTAR_DETALLE = `
INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario, descuento, subtotal)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id;
`.trim();

/**
 * Calcula el subtotal de un ítem redondeado a 2 decimales usando centavos enteros.
 */
export function calcularSubtotalItem(
  cantidad: number,
  precioUnitario: number,
  descuento: number
): number {
  const precioEnCentavos = Math.round(precioUnitario * 100);
  return Math.round(precioEnCentavos * cantidad * (1 - descuento)) / 100;
}

/**
 * Suma subtotales evitando errores de coma flotante.
 */
export function calcularTotalPedido(subtotales: ReadonlyArray<number>): number {
  const totalEnCentavos = subtotales.reduce(
    (acumulado, subtotal) => acumulado + Math.round(subtotal * 100),
    0
  );
  return totalEnCentavos / 100;
}

function convertirFechaIso(valor: Date | string): string {
  return valor instanceof Date ? valor.toISOString() : new Date(valor).toISOString();
}

function mapearItemPedidoCreado(
  id: number,
  item: ItemPedidoCalculado
): ItemPedidoCreado {
  return {
    id,
    productoId: item.productoId,
    nombreProducto: item.nombreProducto,
    cantidad: item.cantidad,
    precioUnitario: item.precioUnitario,
    descuento: item.descuento,
    subtotal: item.subtotal,
  };
}

function mapearPedidoCreado(
  pedido: FilaPedidoInsertadoDb,
  items: ItemPedidoCreado[]
): PedidoCreado {
  return {
    id: pedido.id,
    cooperativaId: pedido.cooperativa_id,
    nombreComprador: pedido.nombre_comprador,
    contactoComprador: pedido.contacto_comprador,
    estado: pedido.estado,
    total: Number(pedido.total),
    creadoEn: convertirFechaIso(pedido.creado_en),
    actualizadoEn: convertirFechaIso(pedido.actualizado_en),
    items,
  };
}

async function ejecutarEnTransaccion<Resultado>(
  consultor: ConsultorDb,
  operacion: (cliente: ClienteDb) => Promise<Resultado>
): Promise<Resultado> {
  if (!consultor.conectar) {
    throw new Error('El consultor de base de datos no soporta transacciones');
  }

  const cliente = await consultor.conectar();
  try {
    await cliente.query('BEGIN', []);
    const resultado = await operacion(cliente);
    await cliente.query('COMMIT', []);
    return resultado;
  } catch (err) {
    await cliente.query('ROLLBACK', []);
    throw err;
  } finally {
    cliente.release();
  }
}

async function obtenerProductosPedido(
  cliente: ClienteDb,
  entrada: CrearPedidoEntrada
): Promise<Map<number, FilaProductoPedidoDb>> {
  const { rows: cooperativas } = await cliente.query<FilaCooperativaDb>(
    SQL_VERIFICAR_COOPERATIVA,
    [entrada.cooperativaId]
  );
  if (cooperativas.length === 0) {
    throw new ErrorHttp(404, 'Cooperativa no encontrada');
  }

  const productosPorId = new Map<number, FilaProductoPedidoDb>();
  const itemsOrdenados = [...entrada.items].sort(
    (a, b) => a.productoId - b.productoId
  );

  for (const item of itemsOrdenados) {
    const { rows } = await cliente.query<FilaProductoPedidoDb>(
      SQL_OBTENER_PRODUCTO_BLOQUEADO,
      [item.productoId]
    );
    const producto = rows[0];
    if (!producto || !producto.activo) {
      throw new ErrorHttp(404, 'Producto no encontrado');
    }
    if (producto.cooperativa_id !== entrada.cooperativaId) {
      throw new ErrorHttp(
        400,
        'Todos los productos deben pertenecer a la misma cooperativa'
      );
    }
    productosPorId.set(producto.id, producto);
  }

  return productosPorId;
}

async function descontarStockYCalcularItems(
  cliente: ClienteDb,
  entrada: CrearPedidoEntrada,
  productosPorId: ReadonlyMap<number, FilaProductoPedidoDb>
): Promise<ItemPedidoCalculado[]> {
  const itemsCalculados: ItemPedidoCalculado[] = [];

  for (const item of entrada.items) {
    const { rows: actualizado } = await cliente.query<FilaStockActualizadoDb>(
      SQL_DESCONTAR_STOCK,
      [item.cantidad, item.productoId]
    );
    if (actualizado.length === 0) {
      throw new ErrorHttp(409, 'Stock insuficiente');
    }

    const producto = productosPorId.get(item.productoId)!;
    const precioUnitario = Number(producto.precio);
    const subtotal = calcularSubtotalItem(
      item.cantidad,
      precioUnitario,
      item.descuento
    );

    itemsCalculados.push({
      productoId: item.productoId,
      nombreProducto: producto.nombre,
      cantidad: item.cantidad,
      precioUnitario,
      descuento: item.descuento,
      subtotal,
    });
  }

  return itemsCalculados;
}

/**
 * Crea un pedido de forma transaccional, descuenta stock y calcula totales en el servidor.
 */
export async function crearPedido(
  entrada: CrearPedidoEntrada,
  consultor: ConsultorDb
): Promise<PedidoCreado> {
  return ejecutarEnTransaccion(consultor, async (cliente) => {
    const productosPorId = await obtenerProductosPedido(cliente, entrada);
    const itemsCalculados = await descontarStockYCalcularItems(
      cliente,
      entrada,
      productosPorId
    );

    const total = calcularTotalPedido(itemsCalculados.map((i) => i.subtotal));

    const { rows: pedidosInsertados } = await cliente.query<FilaPedidoInsertadoDb>(
      SQL_INSERTAR_PEDIDO,
      [
        entrada.cooperativaId,
        entrada.nombreComprador,
        entrada.contactoComprador,
        'pendiente',
        total,
      ]
    );
    const pedido = pedidosInsertados[0]!;

    const itemsCreados: ItemPedidoCreado[] = [];
    for (const item of itemsCalculados) {
      const { rows: detalleInsertado } =
        await cliente.query<FilaDetalleInsertadoDb>(SQL_INSERTAR_DETALLE, [
          pedido.id,
          item.productoId,
          item.cantidad,
          item.precioUnitario,
          item.descuento,
          item.subtotal,
        ]);

      itemsCreados.push(mapearItemPedidoCreado(detalleInsertado[0]!.id, item));
    }

    return mapearPedidoCreado(pedido, itemsCreados);
  });
}
