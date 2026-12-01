import mysql from 'mysql2/promise';
import { config } from './config.js';

let pool;

export function obtenerPool() {
  pool ??= mysql.createPool({
    ...config.db,
    waitForConnections: true,
    connectionLimit: 10,
    charset: 'utf8mb4',
  });
  return pool;
}

export async function cerrarPool() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
