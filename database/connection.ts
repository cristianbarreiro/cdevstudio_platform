/**
 * @module connection
 * @description Pool de conexión PostgreSQL para la plataforma CDev Studio.
 *
 * Uso desde un microservicio:
 *   import { query, getClient, pool } from '../../database/connection.js';
 *
 * Variables de entorno requeridas:
 *   DATABASE_URL  — Connection string completo (prioridad)
 *   ó PGHOST, PGPORT, PGUSER, PGPASSWORD, PGDATABASE (fallback individual)
 */

import dotenv from 'dotenv';
import pg from 'pg';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load database-specific .env, then fallback to root .env (already loaded by services)
dotenv.config({ path: join(__dirname, '.env') });

// ─── Pool Configuration ─────────────────────────────────────────────────────

const poolConfig: pg.PoolConfig = {
  connectionString: process.env.DATABASE_URL,
  // Fallback a variables individuales si DATABASE_URL no está definido
  ...(process.env.DATABASE_URL
    ? {}
    : {
        host: process.env.PGHOST || 'localhost',
        port: parseInt(process.env.PGPORT || '5432', 10),
        user: process.env.PGUSER || 'cdevstudio',
        password: process.env.PGPASSWORD || 'cdevstudio_dev',
        database: process.env.PGDATABASE || 'cdevstudio',
      }),
  // Configuración del pool
  max: parseInt(process.env.PG_POOL_MAX || '10', 10),
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
};

export const pool = new pg.Pool(poolConfig);

// Loggear errores inesperados del pool (no rompen la app)
pool.on('error', (err: Error) => {
  console.error('[DATABASE] Error inesperado en cliente idle del pool:', err.message);
});

// ─── Query Helpers ───────────────────────────────────────────────────────────

/**
 * Ejecuta una consulta SQL simple usando el pool.
 * Para consultas de lectura o escritura sin transacción explícita.
 *
 * @example
 * const { rows } = await query('SELECT * FROM auth.users WHERE email = $1', ['admin@cdevstudio.com']);
 */
export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: readonly unknown[]
): Promise<pg.QueryResult<T>> {
  const start = Date.now();
  const result = await pool.query<T>(text, params as unknown[]);
  const duration = Date.now() - start;

  if (process.env.NODE_ENV === 'development') {
    console.log('[DATABASE] Query ejecutada', { text: text.substring(0, 80), duration: `${duration}ms`, rows: result.rowCount });
  }

  return result;
}

/**
 * Obtiene un cliente dedicado del pool para transacciones multi-statement.
 * ¡IMPORTANTE! Siempre llamar a `client.release()` en el bloque finally.
 *
 * @example
 * const client = await getClient();
 * try {
 *   await client.query('BEGIN');
 *   await client.query('INSERT INTO ...');
 *   await client.query('COMMIT');
 * } catch (err) {
 *   await client.query('ROLLBACK');
 *   throw err;
 * } finally {
 *   client.release();
 * }
 */
export async function getClient(): Promise<pg.PoolClient> {
  return pool.connect();
}

/**
 * Cierra todas las conexiones del pool de forma ordenada.
 * Usar solo durante shutdown de la aplicación.
 */
export async function closePool(): Promise<void> {
  await pool.end();
  console.log('[DATABASE] Pool de conexiones cerrado correctamente.');
}
