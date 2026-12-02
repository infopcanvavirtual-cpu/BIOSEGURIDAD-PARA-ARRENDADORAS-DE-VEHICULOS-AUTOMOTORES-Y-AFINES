// Rutas LTI 1.3: inicio de sesión OIDC, lanzamiento, claves públicas y registro dinámico.
// Flujo completo en docs/02-flujo-lti.md.
import crypto from 'node:crypto';
import express from 'express';
import { createRemoteJWKSet, decodeJwt, jwtVerify } from 'jose';
import { obtenerClave } from './claves.js';
import { SCOPE_SCORE } from './ags.js';
import { firmarSesion } from '../sesion.js';
import { gruposDelAlumno } from '../moodle.js';
import { config } from '../config.js';

const C = 'https://purl.imsglobal.org/spec/lti/claim/';
const CLAIM_AGS = 'https://purl.imsglobal.org/spec/lti-ags/claim/endpoint';
const VIDA_ESTADO_MIN = 10;

export const urlBase = req => config.urlPublica || `${req.protocol}://${req.get('host')}`;

export function rutasLti({ pool, contenido, fetchImpl = fetch }) {
  const r = express.Router();
  r.use(express.urlencoded({ extended: false, limit: '64kb' }));
  const jwksPorPlataforma = new Map();

  // ---------- 1. Inicio de sesión OIDC (Moodle llama aquí primero) ----------
  r.all('/login', async (req, res, next) => {
    try {
      const p = { ...req.query, ...req.body };
      if (!p.iss || !p.login_hint) return error(res, 400, 'Faltan iss o login_hint en el inicio de sesión LTI.');
      const plataforma = await buscarPlataforma(pool, p.iss, p.client_id);
      if (!plataforma) return error(res, 403, 'Esta instancia de Moodle no está registrada en la herramienta.');

      const state = aleatorio(), nonce = aleatorio();
      await pool.query('DELETE FROM lti_estado WHERE creado < NOW() - INTERVAL ? MINUTE', [VIDA_ESTADO_MIN]);
      await pool.query('INSERT INTO lti_estado (state, nonce, plataforma_id) VALUES (?, ?, ?)', [state, nonce, plataforma.id]);

      const destino = new URL(plataforma.auth_login_url);
      destino.search = new URLSearchParams({
        scope: 'openid', response_type: 'id_token', response_mode: 'form_post', prompt: 'none',
        client_id: plataforma.client_id, redirect_uri: `${urlBase(req)}/lti/launch`,
        login_hint: p.login_hint, state, nonce,
        ...(p.lti_message_hint ? { lti_message_hint: p.lti_message_hint } : {}),
      }).toString();
      res.redirect(302, destino.toString());
    } catch (e) { next(e); }
  });

  // ---------- 2. Lanzamiento: Moodle envía el id_token firmado ----------
  r.post('/launch', async (req, res, next) => {
    try {
      const { id_token: idToken, state } = req.body;
      if (!idToken || !state) return error(res, 400, 'Lanzamiento LTI incompleto.');

      const [[estado]] = await pool.query(
        'SELECT nonce, plataforma_id FROM lti_estado WHERE state = ? AND creado >= NOW() - INTERVAL ? MINUTE', [state, VIDA_ESTADO_MIN]);
      await pool.query('DELETE FROM lti_estado WHERE state = ?', [state]);
      if (!estado) return error(res, 403, 'El inicio de sesión venció o no es válido. Vuelve a abrir la actividad.');

      const sinVerificar = decodeJwt(idToken);
      const plataforma = await buscarPlataforma(pool, sinVerificar.iss, audiencia(sinVerificar.aud));
      if (!plataforma || plataforma.id !== estado.plataforma_id) return error(res, 403, 'Plataforma no reconocida.');

      if (!jwksPorPlataforma.has(plataforma.id)) {
        jwksPorPlataforma.set(plataforma.id, createRemoteJWKSet(new URL(plataforma.jwks_url)));
      }
      const { payload: t } = await jwtVerify(idToken, jwksPorPlataforma.get(plataforma.id), {
        issuer: plataforma.issuer, audience: plataforma.client_id, clockTolerance: 60,
      });

      if (t.nonce !== estado.nonce) return error(res, 403, 'nonce inválido.');
      if (t[C + 'deployment_id'] !== plataforma.deployment_id) return error(res, 403, 'deployment_id no coincide con el registro.');
      if (t[C + 'version'] !== '1.3.0') return error(res, 400, 'Se requiere LTI 1.3.');
      if (t[C + 'message_type'] !== 'LtiResourceLinkRequest') return error(res, 400, 'Tipo de mensaje LTI no admitido.');
      const contexto = t[C + 'context'];
      if (!contexto?.id || !t.sub) return error(res, 400, 'El lanzamiento no trae curso o usuario.');

      const roles = t[C + 'roles'] ?? [];
      const rol = roles.some(x => /#(Instructor|Administrator)$/.test(x)) ? 'docente' : 'alumno';
      const ags = t[CLAIM_AGS];
      const lineitem = ags?.scope?.includes(SCOPE_SCORE) ? ags.lineitem ?? null : null;

      const ids = await registrarAcceso(pool, {
        plataforma, cursoId: contenido.cursoId, contexto, lineitem, rol,
        usuario: { sub: String(t.sub), nombre: t.name ?? [t.given_name, t.family_name].filter(Boolean).join(' '), correo: t.email ?? null },
      });
      asignarSeccion(pool, plataforma, contexto.id, t.sub, ids, fetchImpl).catch(e => console.warn('Sección no asignada:', e.message));

      const token = await firmarSesion({
        m: ids.matriculaId, p: ids.promocionId, rol,
        sub: `${plataforma.id}:${t.sub}`, nombre: t.given_name ?? t.name ?? '',
        nota: Boolean(lineitem),
      });
      res.redirect(303, `${urlBase(req)}/curso/index.html#sesion=${encodeURIComponent(token)}`);
    } catch (e) {
      if (e.code?.startsWith?.('ERR_JW')) return error(res, 403, `Firma de Moodle no válida (${e.code}).`);
      next(e);
    }
  });

  // ---------- 3. Claves públicas de la herramienta ----------
  r.get('/jwks', async (_req, res, next) => {
    try { res.json({ keys: [(await obtenerClave(pool)).publica] }); } catch (e) { next(e); }
  });

  // ---------- 4. Registro dinámico (Moodle 4.x: "Registrar herramienta" pegando /lti/registro) ----------
  r.get('/registro', async (req, res, next) => {
    try {
      const { openid_configuration: urlConfig, registration_token: tokenRegistro } = req.query;
      if (!urlConfig) return error(res, 400, 'Abre esta dirección desde Moodle: Administración del sitio → Herramientas externas → Gestionar herramientas.');
      const cabeceras = tokenRegistro ? { Authorization: `Bearer ${tokenRegistro}` } : {};
      if (!permitido(urlConfig)) return error(res, 403, `Este Moodle no está en MOODLE_PERMITIDOS: ${new URL(urlConfig).origin}`);
      const conf = await (await fetchImpl(urlConfig, { headers: cabeceras })).json();
      if (!permitido(conf.issuer) || !permitido(conf.registration_endpoint)) return error(res, 403, 'La configuración de Moodle apunta a un sitio no permitido.');
      const base = urlBase(req);

      const solicitud = {
        application_type: 'web',
        response_types: ['id_token'],
        grant_types: ['implicit', 'client_credentials'],
        initiate_login_uri: `${base}/lti/login`,
        redirect_uris: [`${base}/lti/launch`],
        client_name: 'INFOP Virtual · Cursos',
        jwks_uri: `${base}/lti/jwks`,
        token_endpoint_auth_method: 'private_key_jwt',
        scope: [SCOPE_SCORE, 'https://purl.imsglobal.org/spec/lti-ags/scope/lineitem',
          'https://purl.imsglobal.org/spec/lti-ags/scope/result.readonly'].join(' '),
        'https://purl.imsglobal.org/spec/lti-tool-configuration': {
          domain: new URL(base).host,
          target_link_uri: `${base}/lti/launch`,
          description: 'Cursos de INFOP Virtual con seguimiento y envío de notas.',
          claims: ['iss', 'sub', 'name', 'given_name', 'family_name', 'email'],
          messages: [{ type: 'LtiResourceLinkRequest' }],
        },
      };
      const resp = await fetchImpl(conf.registration_endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...cabeceras },
        body: JSON.stringify(solicitud),
      });
      const registro = await resp.json();
      if (!resp.ok || !registro.client_id) return error(res, 502, `Moodle rechazó el registro: ${JSON.stringify(registro).slice(0, 300)}`);

      const deployment = registro['https://purl.imsglobal.org/spec/lti-tool-configuration']?.deployment_id;
      await pool.query(
        `INSERT INTO plataforma (nombre, issuer, client_id, deployment_id, auth_login_url, auth_token_url, jwks_url)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE deployment_id = VALUES(deployment_id), auth_login_url = VALUES(auth_login_url),
           auth_token_url = VALUES(auth_token_url), jwks_url = VALUES(jwks_url), activa = TRUE`,
        [new URL(conf.issuer).host, conf.issuer, registro.client_id, String(deployment ?? '1'),
          conf.authorization_endpoint, conf.token_endpoint, conf.jwks_uri]);

      res.type('html').send(`<!doctype html><meta charset="utf-8"><title>Registro completado</title>
<body style="font-family:system-ui;padding:24px"><h1>Herramienta registrada</h1>
<p>Moodle (${escapar(conf.issuer)}) quedó conectado. Cierra esta ventana y activa la herramienta en la lista.</p>
<script>(window.opener||window.parent).postMessage({subject:'org.imsglobal.lti.close'},'*');</script></body>`);
    } catch (e) { next(e); }
  });

  return r;
}

async function buscarPlataforma(pool, issuer, clientId) {
  const [filas] = clientId
    ? await pool.query('SELECT * FROM plataforma WHERE issuer = ? AND client_id = ? AND activa', [issuer, clientId])
    : await pool.query('SELECT * FROM plataforma WHERE issuer = ? AND activa', [issuer]);
  return filas.length === 1 ? filas[0] : (clientId ? null : filas[0] ?? null);
}

async function registrarAcceso(pool, { plataforma, cursoId, contexto, lineitem, rol, usuario }) {
  const con = await pool.getConnection();
  try {
    await con.beginTransaction();
    const [p] = await con.query(
      `INSERT INTO promocion (plataforma_id, curso_id, moodle_course_id, nombre, lineitem_url) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), lineitem_url = COALESCE(VALUES(lineitem_url), lineitem_url), id = LAST_INSERT_ID(id)`,
      [plataforma.id, cursoId, String(contexto.id), contexto.title ?? contexto.label ?? `Curso ${contexto.id}`, lineitem]);
    const [u] = await con.query(
      `INSERT INTO participante (plataforma_id, moodle_user_id, nombre, correo) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), correo = VALUES(correo), id = LAST_INSERT_ID(id)`,
      [plataforma.id, usuario.sub, usuario.nombre || null, usuario.correo]);
    const [m] = await con.query(
      `INSERT INTO matricula (participante_id, promocion_id, rol) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE rol = VALUES(rol), ultimo_acceso = CURRENT_TIMESTAMP, id = LAST_INSERT_ID(id)`,
      [u.insertId, p.insertId, rol]);
    await con.commit();
    return { promocionId: p.insertId, participanteId: u.insertId, matriculaId: m.insertId };
  } catch (e) {
    await con.rollback();
    throw e;
  } finally {
    con.release();
  }
}

async function asignarSeccion(pool, plataforma, moodleCursoId, moodleUsuarioId, ids, fetchImpl) {
  const grupos = await gruposDelAlumno(plataforma.issuer, moodleCursoId, moodleUsuarioId, { fetchImpl });
  if (!grupos.length) return;
  const g = grupos[0];
  const [s] = await pool.query(
    `INSERT INTO seccion (promocion_id, moodle_group_id, nombre) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE nombre = VALUES(nombre), id = LAST_INSERT_ID(id)`, [ids.promocionId, g.id, g.nombre]);
  await pool.query('UPDATE matricula SET seccion_id = ? WHERE id = ?', [s.insertId, ids.matriculaId]);
}

function permitido(url) {
  if (!config.moodlePermitidos.length) return false;
  try {
    const u = new URL(url);
    return config.moodlePermitidos.some(p => { const b = new URL(p); return u.origin === b.origin && u.pathname.startsWith(b.pathname.replace(/\/$/, '') + '/') || u.href === b.href; });
  } catch { return false; }
}

const aleatorio = () => crypto.randomBytes(24).toString('base64url');
const audiencia = aud => Array.isArray(aud) ? aud[0] : aud;
const escapar = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

function error(res, estado, mensaje) {
  res.status(estado).type('html').send(`<!doctype html><meta charset="utf-8"><title>No se pudo abrir el curso</title>
<body style="font-family:system-ui;padding:24px"><h1>No se pudo abrir el curso</h1><p>${escapar(mensaje)}</p></body>`);
}
