/**
 * Error de dominio con código de estado HTTP asociado.
 */
export class ErrorHttp extends Error {
  readonly status: number;

  constructor(status: number, mensaje: string) {
    super(mensaje);
    this.name = 'ErrorHttp';
    this.status = status;
  }
}

/**
 * Producto devuelto por el endpoint de catálogo con únicamente las columnas usadas por el frontend.
 */
export interface ProductoCatalogo {
  id: number;
  nombre: string;
  precio: number;
  stock: number;
}

/**
 * Parámetros validados para listar productos de una cooperativa.
 */
export interface ConsultaProductos {
  cooperativaId: number;
  pagina: number;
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
 * Conexión dedicada para ejecutar múltiples consultas dentro de una transacción.
 */
export interface ClienteDb {
  query<Fila>(
    sql: string,
    parametros: ReadonlyArray<string | number>
  ): Promise<{ rows: Fila[] }>;
  release(): void;
}

/**
 * Abstracción mínima para ejecutar consultas SQL parametrizadas.
 */
export interface ConsultorDb {
  query<Fila>(
    sql: string,
    parametros: ReadonlyArray<string | number>
  ): Promise<{ rows: Fila[] }>;
  conectar?: () => Promise<ClienteDb>;
}
