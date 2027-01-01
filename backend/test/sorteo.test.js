import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortear, ordenOpciones } from '../src/sorteo.js';

const banco = Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, categoria: `c${i % 10}` }));

test('con 30 preguntas: una por categoría y nada repetido en el segundo intento', () => {
  for (let k = 0; k < 200; k++) {
    const a = sortear(banco, new Set(), 10);
    const b = sortear(banco, new Set(a.map(p => p.id)), 10);
    for (const s of [a, b]) assert.equal(new Set(s.map(p => p.categoria)).size, 10);
    assert.equal(new Set([...a, ...b].map(p => p.id)).size, 20);
  }
});

test('si el banco no alcanza, usa primero las no vistas y completa', () => {
  const corto = banco.slice(0, 15), vistas = new Set(corto.slice(0, 10).map(p => p.id));
  const s = sortear(corto, vistas, 10);
  assert.equal(new Set(s.map(p => p.id)).size, 10);
  assert.equal(s.filter(p => !vistas.has(p.id)).length, 5);
});

test('todas las preguntas salen con frecuencia parecida', () => {
  const n = new Map();
  for (let k = 0; k < 3000; k++) for (const p of sortear(banco, new Set(), 10)) n.set(p.id, (n.get(p.id) ?? 0) + 1);
  for (const v of n.values()) assert.ok(v > 800 && v < 1200, String(v)); // esperado: 1000
});

test('el orden de las opciones es una permutación, estable por intento y variada entre intentos', () => {
  const o = ordenOpciones('intento-a', 'p1', 4);
  assert.deepEqual([...o].sort(), [0, 1, 2, 3]);
  assert.deepEqual(ordenOpciones('intento-a', 'p1', 4), o);
  const posiciones = [0, 0, 0, 0];
  for (let k = 0; k < 4000; k++) posiciones[ordenOpciones(`i${k}`, 'p1', 4).indexOf(0)]++;
  for (const v of posiciones) assert.ok(v > 850 && v < 1150, String(v));
});
