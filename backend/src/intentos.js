// Registro y calificación de intentos en el servidor (docs/04-evaluacion.md).
// El navegador envía qué eligió; el servidor califica con el banco oficial, aplica 8/10 y 2 intentos,
// calcula la nota final del curso y la envía a Moodle.
import { config } from './config.js';
import { notaFinal, intentosRestantes } from './calificacion.js';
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

/** Valida, califica y guarda un intento. Idempotente por attemptId. */
export async function registrarIntento(pool, contenido, sesion, cuerpo, { fetchImpl = fetch } = {}) {
  const { attemptId, unitId, responses } = cuerpo ?? {};
  if (typeof attemptId !== 'string' || !/^[\w-]{16,64}$/.test(attemptId)) throw new ErrorIntento(400, 'attemptId inválido.');
  const unidad = contenido.unidades.get(unitId);
  if (!unidad) throw new ErrorIntento(400, 'Unidad desconocida.');
  if (!Array.isArray(responses) || responses.length !== N) throw new ErrorIntento(400, `Se esperan ${N} respuestas.`);

  // Repetición del mismo envío (por ejemplo, la red falló): devolver el resultado guardado.
  const [[previo]] = await pool.query('SELECT matricula_id, aciertos FROM intento WHERE id = ?', [attemptId]);
  if (previo) {
    if (previo.matricula_id !== sesion.m) throw new ErrorIntento(409, 'Ese intento pertenece a otra persona.');
    return resultado(pool, contenido, sesion, unidad, Number(previo.aciertos), attemptId, fetchImpl);
  }

  // Calificar con el banco oficial.
  const vistas = new Set();
  let aciertos = 0;
  const filas = responses.map((r, orden) => {
    const p = unidad.banco.preguntas.get(r?.questionId);
    if (!p || p.activa === false) throw new ErrorIntento(400, `Pregunta desconocida: ${r?.questionId}`);
    if (vistas.has(p.id)) throw new ErrorIntento(400, `Pregunta repetida: ${p.id}`);
    vistas.add(p.id);
    if (!Number.isInteger(r.choice) || r.choice < 0 || r.choice >= p.opciones.length) throw new ErrorIntento(400, `Opción inválida en ${p.id}`);
    const correcta = r.choice === p.correcta;
    if (correcta) aciertos++;
    return [attemptId, p.dbId, orden + 1, r.choice, correcta];
  });

  const con = await pool.getConnection();
  try {
    await con.beginTransaction();
    // Bloquea la matrícula para que dos envíos simultáneos no superen el límite de intentos.
    await con.query('SELECT id FROM matricula WHERE id = ? FOR UPDATE', [sesion.m]);

    const numeros = [...contenido.unidades.keys()];
    const posicion = numeros.indexOf(unitId);
    if (posicion > 0) {
      const anterior = contenido.unidades.get(numeros[posicion - 1]);
      const [[a]] = await con.query('SELECT MAX(aciertos) AS mejor FROM intento WHERE matricula_id = ? AND unidad_id = ?', [sesion.m, anterior.dbId]);
      if ((a?.mejor ?? -1) < config.evaluacion.aprobarUnidad) throw new ErrorIntento(403, 'Primero aprueba la unidad anterior.');
    }
    const [[{ usados }]] = await con.query('SELECT COUNT(*) AS usados FROM intento WHERE matricula_id = ? AND unidad_id = ?', [sesion.m, unidad.dbId]);
    if (Number(usados) >= config.evaluacion.intentos) throw new ErrorIntento(409, `Ya usaste tus ${config.evaluacion.intentos} intentos de esta unidad.`);

    await con.query(
      'INSERT INTO intento (id, matricula_id, unidad_id, banco_version, numero, finalizado, aciertos) VALUES (?, ?, ?, ?, ?, NOW(), ?)',
      [attemptId, sesion.m, unidad.dbId, unidad.banco.version, Number(usados) + 1, aciertos]);
    await con.query('INSERT INTO respuesta (intento_id, pregunta_id, orden, eleccion, es_correcta) VALUES ?', [filas]);
    await con.commit();
  } catch (e) {
    await con.rollback();
    throw e;
  } finally {
    con.release();
  }
  return resultado(pool, contenido, sesion, unidad, aciertos, attemptId, fetchImpl);
}

async function resultado(pool, contenido, sesion, unidad, aciertos, attemptId, fetchImpl) {
  const progreso = await progresoDe(pool, contenido, sesion.m);
  const envio = await enviarNotaDe(pool, sesion.m, attemptId, progreso, contenido, fetchImpl);
  return {
    unidad: unidad.id,
    aciertos,
    aprobado: aciertos >= config.evaluacion.aprobarUnidad,
    restantes: progreso.unidades[unidad.id].restantes,
    nota: progreso.nota,
    envio,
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
