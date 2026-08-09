/**
 * @module run-seeds
 * @description Ejecuta todos los archivos SQL de seeds en orden secuencial.
 * Uso: npm run seed (desde database/)
 */

import { readdir, readFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../connection.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SEEDS_DIR = join(__dirname, '..', 'seeds');

async function runSeeds(): Promise<void> {
  console.log('\n🌱 [SEEDS] Iniciando carga de datos iniciales...\n');

  const files = (await readdir(SEEDS_DIR))
    .filter((f) => f.endsWith('.sql'))
    .sort();

  if (files.length === 0) {
    console.log('⚠️  No se encontraron archivos .sql en seeds/');
    return;
  }

  const client = await pool.connect();

  try {
    for (const file of files) {
      const filePath = join(SEEDS_DIR, file);
      const sql = await readFile(filePath, 'utf-8');

      console.log(`  ▶ Ejecutando ${file}...`);
      await client.query(sql);
      console.log(`  ✅ ${file} completado.`);
    }

    console.log(`\n🌱 [SEEDS] ${files.length} archivo(s) ejecutados correctamente.\n`);
  } catch (error) {
    console.error('\n❌ [SEEDS] Error ejecutando seeds:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runSeeds();
