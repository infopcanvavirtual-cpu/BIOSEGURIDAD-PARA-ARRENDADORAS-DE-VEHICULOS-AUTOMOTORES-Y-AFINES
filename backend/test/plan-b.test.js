import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerActividades } from '../src/config.js';
import { enviarNotaPorServicioWeb } from '../src/moodle.js';

const datos = { cursoId: '3067', actividadId: 45210, usuarioId: '25', nota: 33.33 };
const responder = (cuerpo, estado = 200) => async () => new Response(JSON.stringify(cuerpo), { status: estado });

test('lee la lista curso:actividad y avisa si está mal escrita', () => {
  assert.deepEqual([...leerActividades('3067:45210, 3068:9')], [['3067', 45210], ['3068', 9]]);
  assert.equal(leerActividades('').size, 0);
  assert.throws(() => leerActividades('3067'), /curso:actividad/);
});

test('envía la nota sin cabecera Authorization', async () => {
  let pedido;
  await enviarNotaPorServicioWeb('https://moodle.example/sub', datos, {
    token: 't0k', fetchImpl: async (url, o) => { pedido = { url: String(url), ...o }; return new Response('0'); },
  });
  assert.equal(pedido.url, 'https://moodle.example/sub/webservice/rest/server.php');
  assert.equal(new Headers(pedido.headers).get('authorization'), null);
  assert.equal(pedido.body.get('wsfunction'), 'core_grades_update_grades');
  assert.equal(pedido.body.get('grades[0][grade]'), '33.33');
});

test('un rechazo de Moodle se informa y no se da por enviado', async () => {
  const con = fetchImpl => enviarNotaPorServicioWeb('https://moodle.example', datos, { token: 't', fetchImpl });
  await assert.rejects(con(responder({ exception: 'x', errorcode: 'invalidtoken', message: 'Token no válido' })), /invalidtoken/);
  await assert.rejects(con(responder(1)), /no guardó/);
  await assert.rejects(con(responder({}, 500)), /500/);
});
