import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearApp } from '../src/app.js';

async function llamar(pool, ruta) {
  const servidor = crearApp({ pool }).listen(0);
  try {
    const { port } = servidor.address();
    const res = await fetch(`http://127.0.0.1:${port}${ruta}`);
    return { status: res.status, cuerpo: await res.json() };
  } finally {
    servidor.close();
  }
}

test('/salud responde ok cuando la BD contesta', async () => {
  const { status, cuerpo } = await llamar({ query: async () => [[{ 1: 1 }]] }, '/salud');
  assert.equal(status, 200);
  assert.deepEqual(cuerpo, { estado: 'ok', bd: 'ok' });
});

test('/salud responde 503 cuando la BD no contesta', async () => {
  const { status } = await llamar({ query: async () => { throw new Error('sin BD'); } }, '/salud');
  assert.equal(status, 503);
});

test('una ruta desconocida responde 404', async () => {
  const { status } = await llamar({ query: async () => [] }, '/no-existe');
  assert.equal(status, 404);
});
