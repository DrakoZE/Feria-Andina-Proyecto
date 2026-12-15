/**
 * Producto devuelto por GET /productos para mostrar en el catálogo.
 */
export interface ProductoCatalogo {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

/**
 * Respuesta JSON de GET /productos.
 */
export interface RespuestaProductos {
  productos: ProductoCatalogo[];
  pagina: number;
  porPagina: number;
}

/**
 * Estado del ciclo asíncrono de carga del catálogo.
 */
export type EstadoCarga = 'inactivo' | 'cargando' | 'exito' | 'error';
