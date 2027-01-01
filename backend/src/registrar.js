// Registro manual de un Moodle, para cuando el registro automático no funciona (docs/12-plan-b.md).
// Uso: node src/registrar.js <dirección de Moodle> <ID de cliente> <ID de despliegue>
import { pathToFileURL } from 'node:url';
import { config } from './config.js';
import { cerrarPool, obtenerPool } from './db.js';

export async function registrarPlataforma(pool, direccion, clientId, deploymentId) {
  const url = new URL(direccion);
  const issuer = (url.origin + url.pathname).replace(/\/+$/, '');
  if (!clientId || !/^\d+$/.test(String(deploymentId ?? ''))) throw new Error('Faltan el ID de cliente o el ID de despliegue (un número).');
  if (!config.moodlePermitidos.includes(issuer)) throw new Error(`${issuer} no está en MOODLE_PERMITIDOS.`);
  await pool.query(
    `INSERT INTO plataforma (nombre, issuer, client_id, deployment_id, auth_login_url, auth_token_url, jwks_url)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE deployment_id = VALUES(deployment_id), auth_login_url = VALUES(auth_login_url),
       auth_token_url = VALUES(auth_token_url), jwks_url = VALUES(jwks_url), activa = TRUE`,
    [url.host, issuer, clientId, String(deploymentId), `${issuer}/mod/lti/auth.php`, `${issuer}/mod/lti/token.php`, `${issuer}/mod/lti/certs.php`]);
  return issuer;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [direccion, clientId, deploymentId] = process.argv.slice(2);
  if (!direccion) {
    console.error('Uso: node src/registrar.js <dirección de Moodle> <ID de cliente> <ID de despliegue>');
    process.exit(1);
  }
  try {
    console.log(`Moodle registrado: ${await registrarPlataforma(obtenerPool(), direccion, clientId, deploymentId)}`);
  } catch (e) {
    console.error('No se pudo registrar:', e.message);
    process.exitCode = 1;
  } finally { await cerrarPool(); }
}
