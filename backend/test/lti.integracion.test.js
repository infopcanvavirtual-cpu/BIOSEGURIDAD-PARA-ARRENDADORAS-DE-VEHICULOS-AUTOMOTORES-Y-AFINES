// Prueba de punta a punta con un Moodle simulado: registro dinámico, inicio de sesión OIDC,
// lanzamiento firmado, intentos calificados en el servidor y nota enviada por AGS.
// Necesita una BD MariaDB vacía para pruebas:
//   TEST_DB_NOMBRE=infop_test DB_USUARIO=infop DB_CLAVE=x npm test
// Sin TEST_DB_NOMBRE la prueba se omite.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import mysql from 'mysql2/promise';
import { SignJWT, exportJWK, generateKeyPair, jwtVerify, createRemoteJWKSet } from 'jose';

const BD = process.env.TEST_DB_NOMBRE;
const omitir = !BD && 'Define TEST_DB_NOMBRE para ejecutar la prueba de integración';
const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..', '..');

let banco, moodle, herramienta, pool, urlMoodle, urlHerramienta, contenido;
const recibidas = [];
const C = 'https://purl.imsglobal.org/spec/lti/claim/';

// Banco "oficial" inventado: 24 preguntas por unidad en una carpeta aparte, como en producción.
async function bancoPrueba() {
  const carpeta = await fs.mkdtemp(path.join(os.tmpdir(), 'banco-'));
  for (const u of ['01', '02', '03']) {
    const preguntas = Array.from({ length: 24 }, (_, i) => ({
      id: `t${u}-${i + 1}`, categoria: `Cat ${i % 8}`, criterio: null, enunciado: `Pregunta ${i + 1}`,
      opciones: ['A', 'B', 'C', 'D'].map(l => `${l}${i}`), correcta: i % 4, explicacion: `SECRETO-${u}-${i}`,
    }));
    await fs.writeFile(path.join(carpeta, `und-${u}.json`), JSON.stringify({ unidad: u, version: 5, preguntas }));
  }
  return carpeta;
}

async function escuchar(app) {
  return new Promise(r => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
}

before(async () => {
  if (omitir) return;
  // --- Moodle simulado ---
  const { privateKey, publicKey } = await generateKeyPair('RS256');
  const jwkPublica = { ...(await exportJWK(publicKey)), kid: 'moodle-1', alg: 'RS256', use: 'sig' };
  const m = express();
  m.use(express.json({ type: ['application/json', 'application/vnd.ims.lis.v1.score+json'] }));
  m.use(express.urlencoded({ extended: false }));
  m.get('/mod/lti/certs.php', (_q, r) => r.json({ keys: [jwkPublica] }));
  m.get('/mod/lti/openid-configuration.php', (q, r) => {
    assert.equal(q.get('authorization'), 'Bearer tok-registro');
    r.json({
      issuer: urlMoodle, authorization_endpoint: `${urlMoodle}/mod/lti/auth.php`, token_endpoint: `${urlMoodle}/mod/lti/token.php`,
      jwks_uri: `${urlMoodle}/mod/lti/certs.php`, registration_endpoint: `${urlMoodle}/mod/lti/openid-registration.php`,
    });
  });
  m.post('/mod/lti/openid-registration.php', (q, r) => {
    assert.equal(q.body.token_endpoint_auth_method, 'private_key_jwt');
    assert.ok(q.body.redirect_uris[0].endsWith('/lti/launch'));
    r.json({ ...q.body, client_id: 'cliente-123', 'https://purl.imsglobal.org/spec/lti-tool-configuration': { deployment_id: '7' } });
  });
  m.post('/mod/lti/token.php', async (q, r) => {
    const jwks = createRemoteJWKSet(new URL(`${urlHerramienta}/lti/jwks`));
    const { payload } = await jwtVerify(q.body.client_assertion, jwks, { issuer: 'cliente-123', audience: `${urlMoodle}/mod/lti/token.php` });
    assert.equal(payload.sub, 'cliente-123');
    r.json({ access_token: 'acceso-ok', token_type: 'Bearer', expires_in: 3600 });
  });
  m.post('/mod/lti/services.php/2/lineitems/5/lineitem/scores', (q, r) => {
    assert.equal(q.get('authorization'), 'Bearer acceso-ok');
    assert.equal(q.query.type_id, '3');
    recibidas.push(q.body);
    r.status(200).json({});
  });
  moodle = await escuchar(m);
  urlMoodle = `http://127.0.0.1:${moodle.address().port}`;
  m.locals.firmar = async (nonce, extra = {}, sub = '1001') => new SignJWT({
    nonce, name: 'Ana López', given_name: 'Ana', email: 'ana@example.com',
    [C + 'deployment_id']: '7', [C + 'version']: '1.3.0', [C + 'message_type']: 'LtiResourceLinkRequest',
    [C + 'context']: { id: '42', title: 'Bioseguridad · Promoción 1' },
    [C + 'roles']: ['http://purl.imsglobal.org/vocab/lis/v2/membership#Learner'],
    'https://purl.imsglobal.org/spec/lti-ags/claim/endpoint': {
      scope: ['https://purl.imsglobal.org/spec/lti-ags/scope/score'],
      lineitem: `${urlMoodle}/mod/lti/services.php/2/lineitems/5/lineitem?type_id=3`,
    },
    ...extra,
  }).setProtectedHeader({ alg: 'RS256', kid: 'moodle-1' }).setIssuer(urlMoodle).setAudience('cliente-123')
    .setSubject(sub).setIssuedAt().setExpirationTime('5m').sign(privateKey);
  moodle.firmar = m.locals.firmar;

  // --- BD de pruebas ---
  process.env.DB_NOMBRE = BD;
  process.env.MOODLE_PERMITIDOS = urlMoodle;
  process.env.SECRETO_SESION = 'secreto-de-prueba';
  const admin = await mysql.createConnection({
    host: process.env.DB_HOST ?? 'localhost', port: Number(process.env.DB_PUERTO ?? 3306),
    user: process.env.DB_USUARIO, password: process.env.DB_CLAVE, multipleStatements: true,
  });
  await admin.query(`DROP DATABASE IF EXISTS \`${BD}\`; CREATE DATABASE \`${BD}\`; USE \`${BD}\`;`);
  await admin.query(await fs.readFile(path.join(aqui, '..', 'db', 'esquema.sql'), 'utf8'));
  await admin.end();

  // --- Herramienta (se importa después de fijar las variables de entorno) ---
  const { obtenerPool } = await import('../src/db.js');
  const { leerContenido, sincronizarContenido } = await import('../src/contenido.js');
  const { crearApp } = await import('../src/app.js');
  pool = obtenerPool();
  banco = await bancoPrueba();
  contenido = await sincronizarContenido(pool, await leerContenido(raiz, banco));
  herramienta = await escuchar(crearApp({ pool, contenido, raizCurso: raiz }));
  urlHerramienta = `http://127.0.0.1:${herramienta.address().port}`;
});

after(async () => {
  if (omitir) return;
  herramienta?.close(); moodle?.close();
  const { cerrarPool } = await import('../src/db.js');
  await cerrarPool();
});

// Abre un intento y prepara respuestas con la cantidad de aciertos pedida (buscando el texto correcto en el banco).
async function abrir(token, unidad) {
  const r = await api(token, `/evaluaciones/${unidad}`, {});
  return { estado: r.status, ...(await r.json()) };
}
const responder = (ev, correctas) => ({
  attemptId: ev.attemptId,
  responses: ev.preguntas.map((q, i) => {
    const p = contenido.unidades.get(ev.unitId).banco.preguntas.get(q.id);
    const bien = q.opciones.indexOf(p.opciones[p.correcta]);
    return i < correctas ? bien : (bien + 1) % q.opciones.length;
  }),
});
const ids = ev => ev.preguntas.map(p => p.id);

async function lanzar() {
  const login = await fetch(`${urlHerramienta}/lti/login?` + new URLSearchParams({
    iss: urlMoodle, login_hint: '1001', client_id: 'cliente-123', target_link_uri: `${urlHerramienta}/lti/launch`, lti_message_hint: 'h1',
  }), { redirect: 'manual' });
  assert.equal(login.status, 302);
  const auth = new URL(login.headers.get('location'));
  assert.equal(auth.origin + auth.pathname, `${urlMoodle}/mod/lti/auth.php`);
  assert.equal(auth.searchParams.get('redirect_uri'), `${urlHerramienta}/lti/launch`);
  return { state: auth.searchParams.get('state'), nonce: auth.searchParams.get('nonce') };
}

async function postLaunch(state, idToken) {
  return fetch(`${urlHerramienta}/lti/launch`, {
    method: 'POST', redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ state, id_token: idToken }),
  });
}

const api = (token, ruta, cuerpo) => fetch(`${urlHerramienta}/api${ruta}`, {
  method: cuerpo ? 'POST' : 'GET',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: cuerpo ? JSON.stringify(cuerpo) : undefined,
});

test('flujo completo: registro, lanzamiento, intentos y nota en Moodle', { skip: omitir }, async () => {
  // Registro dinámico
  const reg = await fetch(`${urlHerramienta}/lti/registro?` + new URLSearchParams({
    openid_configuration: `${urlMoodle}/mod/lti/openid-configuration.php`, registration_token: 'tok-registro',
  }));
  assert.equal(reg.status, 200, await reg.clone().text());
  assert.match(await reg.text(), /org\.imsglobal\.lti\.close/);
  const [[plataforma]] = await pool.query('SELECT * FROM plataforma');
  assert.equal(plataforma.client_id, 'cliente-123');
  assert.equal(plataforma.deployment_id, '7');

  // Lanzamiento
  const { state, nonce } = await lanzar();
  const launch = await postLaunch(state, await moodle.firmar(nonce));
  assert.equal(launch.status, 303, await launch.clone().text());
  const destino = new URL(launch.headers.get('location'));
  assert.equal(destino.pathname, '/curso/index.html');
  const token = new URLSearchParams(destino.hash.slice(1)).get('sesion');
  assert.ok(token);

  // El estado no se puede reutilizar
  assert.equal((await postLaunch(state, await moodle.firmar(nonce))).status, 403);

  const [[pr]] = await pool.query('SELECT * FROM promocion');
  assert.equal(pr.moodle_course_id, '42');
  assert.equal(pr.nombre, 'Bioseguridad · Promoción 1');

  // Sesión
  let s = await (await api(token, '/sesion')).json();
  assert.equal(s.nombre, 'Ana');
  assert.equal(s.unidades['01'].restantes, 2);

  // Unidad 02 bloqueada
  assert.equal((await abrir(token, '02')).estado, 403);

  // Se abre el intento 1. Lo que llega al navegador no permite saber cuál es la correcta.
  const ev1 = await abrir(token, '01');
  assert.equal(ev1.estado, 200, JSON.stringify(ev1));
  assert.equal(new Set(ids(ev1)).size, 10);
  for (const q of ev1.preguntas) assert.deepEqual(Object.keys(q).sort(), ['categoria', 'enunciado', 'id', 'opciones']);
  assert.doesNotMatch(JSON.stringify(ev1), /SECRETO|correcta|explicacion/);

  // Cerrar y volver: mismo intento, mismas preguntas y mismo orden de opciones. No gasta otro intento.
  const otra = await abrir(token, '01');
  assert.equal(otra.retomado, true);
  assert.deepEqual([otra.attemptId, otra.preguntas], [ev1.attemptId, ev1.preguntas]);
  s = await (await api(token, '/sesion')).json();
  assert.equal(s.unidades['01'].restantes, 2);

  // Envíos inválidos: no cierran el intento
  assert.equal((await api(token, '/intentos', { attemptId: ev1.attemptId, responses: [0, 1] })).status, 400);
  assert.equal((await api(token, '/intentos', { attemptId: ev1.attemptId, responses: Array(10).fill(9) })).status, 400);
  assert.equal((await api(token, '/intentos', { attemptId: crypto.randomUUID(), responses: Array(10).fill(0) })).status, 409);

  // Intento 1 de la unidad 01: 7/10, no aprueba; el servidor ignora lo que diga el navegador sobre aciertos
  let r = await api(token, '/intentos', { ...responder(ev1, 7), correctCount: 10 });
  let cuerpo = await r.json();
  assert.equal(r.status, 200, JSON.stringify(cuerpo));
  assert.deepEqual([cuerpo.aciertos, cuerpo.aprobado, cuerpo.restantes, cuerpo.envio], [7, false, 1, 'enviado']);
  assert.equal(cuerpo.nota, 23.33);
  assert.equal(recibidas.at(-1).scoreGiven, 23.33);
  assert.equal(recibidas.at(-1).userId, '1001');
  assert.equal(recibidas.at(-1).activityProgress, 'InProgress');
  // Con un intento disponible, no se revelan las respuestas correctas.
  assert.doesNotMatch(JSON.stringify(cuerpo), /SECRETO|"correcta"/);
  assert.equal(cuerpo.revision.filter(x => x.bien).length, 7);

  // Reenvío del mismo intento: no cuenta dos veces ni cambia el resultado
  r = await api(token, '/intentos', responder(ev1, 10));
  cuerpo = await r.json();
  assert.deepEqual([cuerpo.aciertos, cuerpo.restantes], [7, 1]);

  // Intento 2: ninguna pregunta repetida. 9/10, aprueba; se conserva el mejor y ya se ve la explicación
  const ev2 = await abrir(token, '01');
  assert.notEqual(ev2.attemptId, ev1.attemptId);
  assert.deepEqual(ids(ev2).filter(id => ids(ev1).includes(id)), []);
  cuerpo = await (await api(token, '/intentos', responder(ev2, 9))).json();
  assert.deepEqual([cuerpo.aciertos, cuerpo.aprobado, cuerpo.restantes, cuerpo.nota], [9, true, 0, 30]);
  assert.match(cuerpo.revision[0].explicacion, /SECRETO/);

  // Intento 3: rechazado
  assert.equal((await abrir(token, '01')).estado, 409);

  // Unidad 02 ya disponible. Dos pestañas a la vez reciben el mismo intento.
  const [p1, p2] = await Promise.all([abrir(token, '02'), abrir(token, '02')]);
  assert.equal(p1.attemptId, p2.attemptId);
  // Dos envíos simultáneos cuentan una sola vez.
  const dobles = await Promise.all([1, 2].map(async () => (await api(token, '/intentos', responder(p1, 8))).json()));
  assert.deepEqual(dobles.map(d => d.nota), [56.67, 56.67]);

  s = await (await api(token, '/sesion')).json();
  assert.deepEqual([s.unidades['01'].mejor, s.unidades['02'].mejor, s.unidades['03'].mejor], [9, 8, null]);

  const [[{ n }]] = await pool.query('SELECT COUNT(*) AS n FROM respuesta');
  assert.equal(Number(n), 30);
});

test('un intento abierto no se puede enviar desde otra cuenta', { skip: omitir }, async () => {
  const entrar = async sub => {
    const { state, nonce } = await lanzar();
    const l = await postLaunch(state, await moodle.firmar(nonce, {}, sub));
    return new URLSearchParams(new URL(l.headers.get('location')).hash.slice(1)).get('sesion');
  };
  const [luis, eva] = [await entrar('2001'), await entrar('2002')];
  const ev = await abrir(luis, '01');
  assert.equal((await api(eva, '/intentos', responder(ev, 10))).status, 409);
  const suyo = await abrir(eva, '01');
  assert.notEqual(suyo.attemptId, ev.attemptId);
});

test('al retirar una pregunta del banco, deja de sortearse y los intentos anteriores se conservan', { skip: omitir }, async () => {
  const { leerContenido, sincronizarContenido } = await import('../src/contenido.js');
  const datos = await leerContenido(raiz, banco);
  datos.bancos['01'].preguntas = datos.bancos['01'].preguntas.slice(0, 20);
  await sincronizarContenido(pool, datos);
  const [[{ activas, todas }]] = await pool.query("SELECT SUM(activa) AS activas, COUNT(*) AS todas FROM pregunta WHERE clave LIKE 't01-%'");
  assert.deepEqual([Number(activas), Number(todas)], [20, 24]);
  datos.bancos['01'].preguntas = datos.bancos['01'].preguntas.slice(0, 9);
  await assert.rejects(sincronizarContenido(pool, datos), /al menos 10/);
});

test('rechaza firmas, nonces y sesiones inválidas', { skip: omitir }, async () => {
  const a = await lanzar();
  assert.equal((await postLaunch(a.state, await moodle.firmar('otro-nonce'))).status, 403);

  const b = await lanzar();
  const { privateKey } = await generateKeyPair('RS256');
  const falsa = await new SignJWT({ nonce: b.nonce }).setProtectedHeader({ alg: 'RS256', kid: 'moodle-1' })
    .setIssuer(urlMoodle).setAudience('cliente-123').setSubject('1001').setIssuedAt().setExpirationTime('5m').sign(privateKey);
  assert.equal((await postLaunch(b.state, falsa)).status, 403);

  const c = await lanzar();
  assert.equal((await postLaunch(c.state, await moodle.firmar(c.nonce, { [C + 'deployment_id']: '99' }))).status, 403);

  assert.equal((await api('token.falso.x', '/sesion')).status, 401);

  const reg = await fetch(`${urlHerramienta}/lti/registro?openid_configuration=${encodeURIComponent('https://otro-moodle.example/conf')}`);
  assert.equal(reg.status, 403);
});

test('sirve el curso y nada más del repositorio', { skip: omitir }, async () => {
  assert.equal((await fetch(`${urlHerramienta}/curso/index.html`)).status, 200);
  assert.equal((await fetch(`${urlHerramienta}/curso/data/curso.js`)).status, 200);
  assert.equal((await fetch(`${urlHerramienta}/curso/unidades/und-01/evaluacion.html`)).status, 200);
  for (const ruta of ['/curso/data/banco/und-01.js', '/curso/data/%62anco/und-01.js', '/curso/data//banco/und-01.js', '/curso/js/../data/banco/und-01.js', '/curso/js/%2e%2e/data/banco/und-01.js', '/curso/data/BANCO/und-01.js',
    '/curso/backend/.env.example', '/curso/docs/README.md', '/curso/README.md', '/curso/%2e%2e/backend/package.json']) {
    assert.equal((await fetch(`${urlHerramienta}${ruta}`)).status, 404, ruta);
  }
});
