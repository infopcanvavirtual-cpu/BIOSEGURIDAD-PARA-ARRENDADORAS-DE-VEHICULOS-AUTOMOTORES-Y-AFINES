// Assignment and Grade Services (AGS): envía la nota al libro de calificaciones de Moodle.
import crypto from 'node:crypto';
import { SignJWT } from 'jose';
import { obtenerClave } from './claves.js';

export const SCOPE_SCORE = 'https://purl.imsglobal.org/spec/lti-ags/scope/score';
const tokens = new Map(); // plataforma.id -> { token, vence }

/** Pide a Moodle un token de acceso firmando una aserción con la clave de la herramienta. */
export async function tokenDeAcceso(pool, plataforma, { fetchImpl = fetch } = {}) {
  const guardado = tokens.get(plataforma.id);
  if (guardado && guardado.vence > Date.now() + 30_000) return guardado.token;

  const { privada, kid } = await obtenerClave(pool);
  const asercion = await new SignJWT({})
    .setProtectedHeader({ alg: 'RS256', kid, typ: 'JWT' })
    .setIssuer(plataforma.client_id)
    .setSubject(plataforma.client_id)
    .setAudience(plataforma.auth_token_url)
    .setJti(crypto.randomUUID())
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(privada);

  const res = await fetchImpl(plataforma.auth_token_url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_assertion_type: 'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',
      client_assertion: asercion,
      scope: SCOPE_SCORE,
    }),
  });
  if (!res.ok) throw new Error(`Moodle rechazó el token (${res.status}): ${(await res.text()).slice(0, 300)}`);
  const datos = await res.json();
  tokens.set(plataforma.id, { token: datos.access_token, vence: Date.now() + (datos.expires_in ?? 3600) * 1000 });
  return datos.access_token;
}

/** URL de puntajes: la del lineitem con "/scores" antes de la consulta (?type_id=…). */
export function urlPuntajes(lineitem) {
  const u = new URL(lineitem);
  u.pathname = u.pathname.replace(/\/$/, '') + '/scores';
  return u.toString();
}

/** Envía la nota final (0 a 100) de un alumno. */
export async function enviarNota(pool, plataforma, { lineitem, userId, nota, completo }, { fetchImpl = fetch } = {}) {
  const token = await tokenDeAcceso(pool, plataforma, { fetchImpl });
  const res = await fetchImpl(urlPuntajes(lineitem), {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/vnd.ims.lis.v1.score+json' },
    body: JSON.stringify({
      userId,
      scoreGiven: nota,
      scoreMaximum: 100,
      activityProgress: completo ? 'Completed' : 'InProgress',
      gradingProgress: 'FullyGraded',
      timestamp: new Date().toISOString(),
    }),
  });
  const texto = await res.text();
  if (!res.ok) {
    if (res.status === 401) tokens.delete(plataforma.id);
    throw new Error(`Moodle rechazó la nota (${res.status}): ${texto.slice(0, 300)}`);
  }
  return texto;
}

/** Solo para pruebas. */
export function olvidarTokens() { tokens.clear(); }
