import { Pool } from 'pg';
import type { ClienteDb, ConsultorDb } from '../types/productos.js';

/**
 * Crea un adaptador de acceso a PostgreSQL a partir de un Pool de conexiones.
 */
export function crearConsultorPool(pool: Pool): ConsultorDb {
  return {
    async query<Fila>(sql: string, parametros: ReadonlyArray<string | number>) {
      const resultado = await pool.query(sql, [...parametros]);
      return { rows: resultado.rows as Fila[] };
    },
    async conectar(): Promise<ClienteDb> {
      const cliente = await pool.connect();
      return {
        async query<Fila>(sql: string, parametros: ReadonlyArray<string | number>) {
          const resultado = await cliente.query(sql, [...parametros]);
          return { rows: resultado.rows as Fila[] };
        },
        release(): void {
          cliente.release();
        },
      };
    },
  };
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

/**
 * Adaptador de acceso a PostgreSQL mediante consultas parametrizadas.
 */
export const db: ConsultorDb = crearConsultorPool(pool);
