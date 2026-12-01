// Reglas de calificación (docs/04-evaluacion.md). Funciones puras, sin BD,
// para que el motor de evaluación y el panel usen exactamente el mismo cálculo.
import { config } from './config.js';

const { preguntasPorIntento, aprobarUnidad, intentos, aprobarCurso } = config.evaluacion;

/** Mejor resultado de cada unidad a partir de los intentos finalizados. */
export function mejoresPorUnidad(intentosFinalizados) {
  const mejores = new Map();
  for (const { unidad, aciertos } of intentosFinalizados) {
    mejores.set(unidad, Math.max(mejores.get(unidad) ?? 0, aciertos));
  }
  return mejores;
}

/** Nota final del curso de 0 a 100: suma de los mejores aciertos × 100 / total posible. */
export function notaFinal(intentosFinalizados, totalUnidades) {
  const total = [...mejoresPorUnidad(intentosFinalizados).values()].reduce((s, n) => s + n, 0);
  const posible = totalUnidades * preguntasPorIntento;
  return Math.round((total * 100 / posible) * 100) / 100;
}

export const unidadAprobada = (aciertos) => aciertos >= aprobarUnidad;
export const cursoAprobado = (nota) => nota >= aprobarCurso;
export const intentosRestantes = (usados) => Math.max(0, intentos - usados);
