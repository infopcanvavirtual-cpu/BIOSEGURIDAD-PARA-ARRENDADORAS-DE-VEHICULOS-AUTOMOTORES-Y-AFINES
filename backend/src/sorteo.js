// Sorteo de preguntas en el servidor (docs/04-evaluacion.md). Funciones puras: no tocan la BD.
import crypto from 'node:crypto';

/** Baraja con el generador seguro de Node. */
export function barajar(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Elige n preguntas. Primero usa las que la persona no ha visto, una por categoría;
 * solo repite si el banco no alcanza.
 */
export function sortear(preguntas, vistas, n) {
  const elegidas = [];
  for (const grupo of [preguntas.filter(p => !vistas.has(p.id)), preguntas.filter(p => vistas.has(p.id))]) {
    const mezcla = barajar(grupo);
    const categorias = new Set(elegidas.map(p => p.categoria));
    const primera = [], resto = [];
    for (const p of mezcla) {
      if (categorias.has(p.categoria)) resto.push(p);
      else { categorias.add(p.categoria); primera.push(p); }
    }
    for (const p of [...primera, ...resto]) {
      if (elegidas.length === n) break;
      elegidas.push(p);
    }
  }
  return barajar(elegidas);
}

/**
 * Orden en que se muestran las opciones: posición -> índice original. Se calcula a partir del intento
 * y la pregunta, así un intento retomado conserva el mismo orden sin guardarlo en la BD.
 */
export function ordenOpciones(attemptId, clave, cantidad) {
  const peso = i => crypto.createHash('sha256').update(`${attemptId}|${clave}|${i}`).digest('hex');
  return Array.from({ length: cantidad }, (_, i) => [peso(i), i]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(x => x[1]);
}
