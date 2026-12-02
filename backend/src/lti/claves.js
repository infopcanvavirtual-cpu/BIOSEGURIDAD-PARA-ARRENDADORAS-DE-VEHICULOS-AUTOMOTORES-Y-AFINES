// Claves RSA de la herramienta. Se crean la primera vez y se guardan en la BD.
// Moodle descarga la pública desde /lti/jwks para verificar las peticiones de la herramienta.
import crypto from 'node:crypto';
import { exportJWK, generateKeyPair, importJWK } from 'jose';

let enMemoria;

export async function obtenerClave(pool) {
  if (enMemoria) return enMemoria;
  const [filas] = await pool.query('SELECT kid, privada, publica FROM herramienta_clave ORDER BY creado DESC LIMIT 1');
  let fila = filas[0];
  if (!fila) {
    const { privateKey, publicKey } = await generateKeyPair('RS256', { extractable: true, modulusLength: 2048 });
    const kid = crypto.randomUUID();
    const privada = { ...(await exportJWK(privateKey)), kid, alg: 'RS256', use: 'sig' };
    const publica = { ...(await exportJWK(publicKey)), kid, alg: 'RS256', use: 'sig' };
    await pool.query('INSERT INTO herramienta_clave (kid, privada, publica) VALUES (?, ?, ?)',
      [kid, JSON.stringify(privada), JSON.stringify(publica)]);
    fila = { kid, privada, publica };
  }
  const privada = typeof fila.privada === 'string' ? JSON.parse(fila.privada) : fila.privada;
  const publica = typeof fila.publica === 'string' ? JSON.parse(fila.publica) : fila.publica;
  enMemoria = { kid: fila.kid, publica, privada: await importJWK(privada, 'RS256') };
  return enMemoria;
}

/** Solo para pruebas. */
export function olvidarClave() { enMemoria = undefined; }
