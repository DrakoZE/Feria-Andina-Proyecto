import type {
  ConsultaProductos,
  ConsultorDb,
  ProductoCatalogo,
  RespuestaProductos,
} from '../types/productos.js';

export const PRODUCTOS_POR_PAGINA = 20;

interface FilaProductoDb {
  id: number;
  nombre: string;
  precio: string | number;
  stock: number;
}

const SQL_LISTAR_PRODUCTOS = `
SELECT id, nombre, precio, stock
FROM productos
WHERE cooperativa_id = $1 AND activo = TRUE
ORDER BY id ASC
LIMIT $2 OFFSET $3;
`.trim();

/**
 * Obtiene una página de 20 productos activos de una cooperativa usando SQL parametrizado.
 */
export async function listarProductosPorCooperativa(
  consulta: ConsultaProductos,
  consultor: ConsultorDb
): Promise<RespuestaProductos> {
  const offset = (consulta.pagina - 1) * PRODUCTOS_POR_PAGINA;
  const { rows } = await consultor.query<FilaProductoDb>(SQL_LISTAR_PRODUCTOS, [
    consulta.cooperativaId,
    PRODUCTOS_POR_PAGINA,
    offset,
  ]);

  const productos: ProductoCatalogo[] = rows.map((fila) => ({
    id: fila.id,
    nombre: fila.nombre,
    precio: Number(fila.precio),
    stock: fila.stock,
  }));

  return {
    productos,
    pagina: consulta.pagina,
    porPagina: PRODUCTOS_POR_PAGINA,
  };
}
