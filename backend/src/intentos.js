// Registro y calificación de intentos en el servidor (docs/04-evaluacion.md).
// El servidor elige las preguntas, guarda cuáles le tocaron a cada persona, califica, aplica 8/10
// y 2 intentos, calcula la nota final del curso y la envía a Moodle.
import crypto from 'node:crypto';
import { config } from './config.js';
import { notaFinal, intentosRestantes } from './calificacion.js';
import { ordenOpciones, sortear } from './sorteo.js';
import { enviarNota } from './lti/ags.js';
import { enviarNotaPorServicioWeb } from './moodle.js';

export class ErrorIntento extends Error {
  constructor(estado, mensaje) { super(mensaje); this.estado = estado; }
}

const N = config.evaluacion.preguntasPorIntento;

/** Avance del alumno por unidad: intentos usados y mejor resultado. */
export async function progresoDe(pool, contenido, matriculaId) {
  const [filas] = await pool.query(
    `SELECT u.numero, COUNT(*) AS usados, MAX(i.aciertos) AS mejor
       FROM intento i JOIN unidad u ON u.id = i.unidad_id
      WHERE i.matricula_id = ? AND i.finalizado IS NOT NULL
      GROUP BY u.numero`, [matriculaId]);
  const porNumero = new Map(filas.map(f => [Number(f.numero), f]));
  const unidades = {};
  for (const [i, id] of [...contenido.unidades.keys()].entries()) {
    const f = porNumero.get(i + 1);
    const usados = Number(f?.usados ?? 0);
    unidades[id] = { usados, restantes: intentosRestantes(usados), mejor: f ? Number(f.mejor) : null };
  }
  const intentos = Object.entries(unidades).filter(([, u]) => u.mejor !== null).map(([unidad, u]) => ({ unidad, aciertos: u.mejor }));
  return { unidades, nota: notaFinal(intentos, contenido.unidades.size) };
}

/** Filas de un intento con la pregunta completa, en el orden en que se muestran. */
async function preguntasDe(con, attemptId) {
  const [filas] = await con.query(
    `SELECT r.orden, r.eleccion, r.es_correcta, p.id, p.clave, p.categoria, p.enunciado, p.contexto, p.opciones, p.correcta, p.explicacion
       FROM respuesta r JOIN pregunta p ON p.id = r.pregunta_id
      WHERE r.intento_id = ? ORDER BY r.orden`, [attemptId]);
  return filas.map(f => {
    const opciones = typeof f.opciones === 'string' ? JSON.parse(f.opciones) : f.opciones;
    return { ...f, opciones, posiciones: ordenOpciones(attemptId, f.clave, opciones.length) };
  });
}

/**
 * Abre un intento, o devuelve el que quedó abierto con las mismas preguntas.
 * La respuesta nunca incluye cuál opción es la correcta.
 */
export async function abrirIntento(pool, contenido, sesion, unitId) {
  const unidad = contenido.unidades.get(unitId);
  if (!unidad) throw new ErrorIntento(400, 'Unidad desconocida.');

  const con = await pool.getConnection();
  try {
    await con.beginTransaction();
    // Bloquea la matrícula para que dos pestañas no abran dos intentos a la vez.
    await con.query('SELECT id FROM matricula WHERE id = ? FOR UPDATE', [sesion.m]);

    const ids = [...contenido.unidades.keys()];
    const posicion = ids.indexOf(unitId);
    if (posicion > 0) {
      const anterior = contenido.unidades.get(ids[posicion - 1]);
      const [[a]] = await con.query('SELECT MAX(aciertos) AS mejor FROM intento WHERE matricula_id = ? AND unidad_id = ?', [sesion.m, anterior.dbId]);
      if ((a?.mejor ?? -1) < config.evaluacion.aprobarUnidad) throw new ErrorIntento(403, 'Primero aprueba la unidad anterior.');
    }

    const [previos] = await con.query('SELECT id, numero, finalizado FROM intento WHERE matricula_id = ? AND unidad_id = ? ORDER BY numero', [sesion.m, unidad.dbId]);
    let intento = previos.find(i => !i.finalizado);
    const retomado = Boolean(intento);
    if (!intento) {
      if (previos.length >= config.evaluacion.intentos) throw new ErrorIntento(409, `Ya usaste tus ${config.evaluacion.intentos} intentos de esta unidad.`);
      const [vistas] = await con.query(
        `SELECT DISTINCT p.clave FROM respuesta r JOIN intento i ON i.id = r.intento_id JOIN pregunta p ON p.id = r.pregunta_id
          WHERE i.matricula_id = ? AND i.unidad_id = ?`, [sesion.m, unidad.dbId]);
      const activas = [...unidad.banco.preguntas.values()].filter(p => p.activa !== false);
      const elegidas = sortear(activas, new Set(vistas.map(v => v.clave)), N);
      intento = { id: crypto.randomUUID(), numero: previos.length + 1 };
      await con.query('INSERT INTO intento (id, matricula_id, unidad_id, banco_version, numero) VALUES (?, ?, ?, ?, ?)',
        [intento.id, sesion.m, unidad.dbId, unidad.banco.version, intento.numero]);
      await con.query('INSERT INTO respuesta (intento_id, pregunta_id, orden) VALUES ?', [elegidas.map((p, i) => [intento.id, p.dbId, i + 1])]);
    }
    const preguntas = await preguntasDe(con, intento.id);
    await con.commit();
    return {
      attemptId: intento.id,
      unitId,
      numero: Number(intento.numero),
      retomado,
      bankVersion: unidad.banco.version,
      preguntas: preguntas.map(p => ({
        id: p.clave, categoria: p.categoria, enunciado: p.enunciado, contexto: p.contexto ?? undefined,
        opciones: p.posiciones.map(original => p.opciones[original]),
      })),
    };
  } catch (e) {
    await con.rollback();
    throw e;
  } finally {
    con.release();
  }
}

/**
 * Califica un intento abierto por el servidor. El navegador solo envía la posición elegida en cada pregunta.
 * Repetir el envío (por ejemplo, si falló la red) devuelve el mismo resultado sin contar otro intento.
 */
export async function registrarIntento(pool, contenido, sesion, cuerpo, { fetchImpl = fetch } = {}) {
  const { attemptId, responses } = cuerpo ?? {};
  if (typeof attemptId !== 'string' || !/^[\w-]{16,64}$/.test(attemptId)) throw new ErrorIntento(400, 'attemptId inválido.');

  const con = await pool.getConnection();
  let unidad, aciertos, preguntas;
  try {
    await con.beginTransaction();
    const [[intento]] = await con.query(
      'SELECT i.matricula_id, i.finalizado, i.aciertos, i.unidad_id FROM intento i WHERE i.id = ? FOR UPDATE', [attemptId]);
    if (!intento) throw new ErrorIntento(409, 'Ese intento no se abrió en la plataforma. Comienza la evaluación de nuevo.');
    if (intento.matricula_id !== sesion.m) throw new ErrorIntento(409, 'Ese intento pertenece a otra persona.');
    unidad = [...contenido.unidades.values()].find(u => u.dbId === intento.unidad_id);
    if (!unidad) throw new ErrorIntento(400, 'Unidad desconocida.');
    preguntas = await preguntasDe(con, attemptId);

    if (intento.finalizado) {
      aciertos = Number(intento.aciertos);
    } else {
      if (!Array.isArray(responses) || responses.length !== preguntas.length) throw new ErrorIntento(400, `Se esperan ${preguntas.length} respuestas.`);
      aciertos = 0;
      for (const [i, p] of preguntas.entries()) {
        const posicion = responses[i];
        if (!Number.isInteger(posicion) || posicion < 0 || posicion >= p.opciones.length) throw new ErrorIntento(400, `Opción inválida en la pregunta ${i + 1}.`);
        p.eleccion = p.posiciones[posicion];
        p.es_correcta = p.eleccion === p.correcta;
        if (p.es_correcta) aciertos++;
        await con.query('UPDATE respuesta SET eleccion = ?, es_correcta = ? WHERE intento_id = ? AND orden = ?', [p.eleccion, p.es_correcta, attemptId, p.orden]);
      }
      await con.query('UPDATE intento SET finalizado = NOW(), aciertos = ? WHERE id = ?', [aciertos, attemptId]);
    }
    await con.commit();
  } catch (e) {
    await con.rollback();
    throw e;
  } finally {
    con.release();
  }
  return resultado(pool, contenido, sesion, unidad, aciertos, attemptId, preguntas, fetchImpl);
}

async function resultado(pool, contenido, sesion, unidad, aciertos, attemptId, preguntas, fetchImpl) {
  const progreso = await progresoDe(pool, contenido, sesion.m);
  const envio = await enviarNotaDe(pool, sesion.m, attemptId, progreso, contenido, fetchImpl);
  const { restantes } = progreso.unidades[unidad.id];
  const aprobado = aciertos >= config.evaluacion.aprobarUnidad;
  // Las respuestas correctas solo salen del servidor al aprobar o al terminar los intentos.
  const mostrarCorrectas = aprobado || restantes <= 0;
  return {
    unidad: unidad.id,
    aciertos,
    aprobado,
    restantes,
    nota: progreso.nota,
    unidades: progreso.unidades,
    envio,
    revision: preguntas.map(p => ({
      bien: Boolean(p.es_correcta),
      elegida: p.posiciones.indexOf(Number(p.eleccion)),
      ...(mostrarCorrectas && { correcta: p.posiciones.indexOf(Number(p.correcta)), explicacion: p.explicacion ?? '' }),
    })),
  };
}

/** Guarda el envío de la nota y lo intenta de inmediato. Devuelve 'enviado', 'pendiente' o 'sin-lti'. */
async function enviarNotaDe(pool, matriculaId, attemptId, progreso, contenido, fetchImpl) {
  const [[datos]] = await pool.query(
    `SELECT pr.lineitem_url, pr.moodle_course_id, pa.moodle_user_id, pl.*
       FROM matricula m JOIN promocion pr ON pr.id = m.promocion_id
       JOIN participante pa ON pa.id = m.participante_id
       JOIN plataforma pl ON pl.id = pr.plataforma_id
      WHERE m.id = ?`, [matriculaId]);
  const actividadId = config.moodleNotasToken ? config.moodleNotasActividades.get(String(datos?.moodle_course_id)) : undefined;
  if (!datos?.lineitem_url && !actividadId) return 'sin-lti';

  await pool.query(
    `INSERT INTO envio_nota (matricula_id, intento_id, nota) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE nota = VALUES(nota)`, [matriculaId, attemptId, progreso.nota]);
  const [[envio]] = await pool.query('SELECT id, estado FROM envio_nota WHERE intento_id = ?', [attemptId]);
  if (envio.estado === 'enviado') return 'enviado';

  const completo = Object.values(progreso.unidades).every(u => u.mejor !== null);
  try {
    const respuesta = actividadId ? await enviarNotaPorServicioWeb(datos.issuer, {
      cursoId: datos.moodle_course_id, actividadId, usuarioId: datos.moodle_user_id, nota: progreso.nota,
    }, { fetchImpl }) : await enviarNota(pool, datos, {
      lineitem: datos.lineitem_url, userId: datos.moodle_user_id, nota: progreso.nota, completo,
    }, { fetchImpl });
    await pool.query("UPDATE envio_nota SET estado = 'enviado', enviado = NOW(), respuesta_moodle = ? WHERE id = ?", [respuesta.slice(0, 2000), envio.id]);
    return 'enviado';
  } catch (e) {
    await pool.query("UPDATE envio_nota SET estado = 'error', reintentos = reintentos + 1, respuesta_moodle = ? WHERE id = ?", [e.message.slice(0, 2000), envio.id]);
    console.warn(`Nota pendiente para la matrícula ${matriculaId}: ${e.message}`);
    return 'pendiente';
  }
}

/** Reintenta los envíos que fallaron (Moodle caído, token vencido…). Se llama cada pocos minutos. */
export async function reintentarPendientes(pool, contenido, { fetchImpl = fetch, maxReintentos = 10 } = {}) {
  const [pendientes] = await pool.query(
    `SELECT e.matricula_id, e.intento_id FROM envio_nota e
      WHERE e.estado <> 'enviado' AND e.reintentos < ?
        AND e.id = (SELECT MAX(id) FROM envio_nota WHERE matricula_id = e.matricula_id)`, [maxReintentos]);
  for (const p of pendientes) {
    const progreso = await progresoDe(pool, contenido, p.matricula_id);
    await enviarNotaDe(pool, p.matricula_id, p.intento_id, progreso, contenido, fetchImpl);
  }
  return pendientes.length;
}
