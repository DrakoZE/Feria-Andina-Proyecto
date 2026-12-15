import { Pool } from 'pg';
import type { ConsultorDb } from '../types/productos.js';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

/**
 * Adaptador de acceso a PostgreSQL mediante consultas parametrizadas.
 */
export const db: ConsultorDb = {
  async query<Fila>(sql: string, parametros: ReadonlyArray<string | number>) {
    const resultado = await pool.query(sql, [...parametros]);
    return { rows: resultado.rows as Fila[] };
  },
};
