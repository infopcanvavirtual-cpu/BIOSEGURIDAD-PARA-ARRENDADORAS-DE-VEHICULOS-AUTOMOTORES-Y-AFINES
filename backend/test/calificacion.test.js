import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notaFinal, unidadAprobada, cursoAprobado, intentosRestantes } from '../src/calificacion.js';

test('aprobar las tres unidades con 8 garantiza aprobar el curso', () => {
  const nota = notaFinal([
    { unidad: 1, aciertos: 8 },
    { unidad: 2, aciertos: 8 },
    { unidad: 3, aciertos: 8 },
  ], 3);
  assert.equal(nota, 80);
  assert.ok(cursoAprobado(nota));
});

test('se conserva el mejor de los intentos de cada unidad', () => {
  const nota = notaFinal([
    { unidad: 1, aciertos: 6 },
    { unidad: 1, aciertos: 9 },
    { unidad: 2, aciertos: 10 },
    { unidad: 3, aciertos: 7 },
  ], 3);
  assert.equal(nota, 86.67);
});

test('7 de 10 no aprueba la unidad', () => {
  assert.equal(unidadAprobada(7), false);
  assert.equal(unidadAprobada(8), true);
});

test('hay 2 intentos por cuestionario', () => {
  assert.equal(intentosRestantes(0), 2);
  assert.equal(intentosRestantes(2), 0);
  assert.equal(intentosRestantes(3), 0);
});

test('sin intentos la nota es 0', () => {
  assert.equal(notaFinal([], 3), 0);
});
