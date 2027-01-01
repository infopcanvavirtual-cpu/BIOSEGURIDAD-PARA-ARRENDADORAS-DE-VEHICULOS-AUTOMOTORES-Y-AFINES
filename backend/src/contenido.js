// Carga el curso desde data/curso.js y el banco oficial desde una carpeta privada (RUTA_BANCO),
// y los sincroniza con la BD. Sin RUTA_BANCO usa el banco de práctica de data/banco, que es público.
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { config } from './config.js';

/** Lee data/curso.js en un entorno aislado y el banco de cada unidad. `oficial` indica de dónde salió el banco. */
export async function leerContenido(raizCurso, rutaBanco = '') {
  const contexto = { window: {} };
  vm.createContext(contexto);
  const ejecutar = async (archivo) => {
    const codigo = await fs.readFile(archivo, 'utf8');
    vm.runInContext(codigo, contexto, { filename: archivo, timeout: 1000 });
  };
  await ejecutar(path.join(raizCurso, 'data', 'curso.js'));
  const curso = contexto.window.INFOP_CURSO;
  if (!curso?.unidades?.length) throw new Error('data/curso.js no define INFOP_CURSO con unidades');
  let bancos = {};
  for (const u of curso.unidades) {
    if (rutaBanco) bancos[u.id] = await leerBancoPrivado(path.join(rutaBanco, `und-${u.id}.json`));
    else await ejecutar(path.join(raizCurso, 'data', 'banco', `und-${u.id}.js`));
  }
  if (!rutaBanco) bancos = contexto.window.INFOP_BANCOS ?? {};
  // Copia simple para soltar referencias al contexto aislado.
  return JSON.parse(JSON.stringify({ curso, bancos, oficial: Boolean(rutaBanco) }));
}

async function leerBancoPrivado(archivo) {
  let texto;
  try { texto = await fs.readFile(archivo, 'utf8'); }
  catch (e) { throw new Error(`No se pudo leer el banco oficial ${archivo}: ${e.code}`); }
  try { return JSON.parse(texto); }
  catch (e) { throw new Error(`El banco oficial ${archivo} no es JSON válido: ${e.message}`); }
}

/**
 * Guarda curso, unidades, criterios y preguntas en la BD (crea o actualiza).
 * Devuelve el contenido con los ids de la BD para usarlo al calificar.
 */
export async function sincronizarContenido(pool, { curso, bancos, oficial = false }) {
  const con = await pool.getConnection();
  try {
    await con.beginTransaction();
    await con.query(
      'INSERT INTO curso (codigo, titulo, version) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE titulo = VALUES(titulo), id = LAST_INSERT_ID(id)',
      [curso.codigo, curso.titulo, curso.version ?? 1]);
    const [[{ id: cursoId }]] = await con.query('SELECT LAST_INSERT_ID() AS id');

    const unidades = new Map();
    for (const [i, u] of curso.unidades.entries()) {
      await con.query(
        'INSERT INTO unidad (curso_id, numero, titulo, horas) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE titulo = VALUES(titulo), horas = VALUES(horas), id = LAST_INSERT_ID(id)',
        [cursoId, i + 1, u.titulo, u.horas?.total ?? 0]);
      const [[{ id: unidadId }]] = await con.query('SELECT LAST_INSERT_ID() AS id');

      const criterios = new Map();
      for (const c of u.criterios ?? []) {
        await con.query(
          'INSERT INTO criterio (unidad_id, clave, descripcion) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion), id = LAST_INSERT_ID(id)',
          [unidadId, c.id, c.texto]);
        const [[{ id }]] = await con.query('SELECT LAST_INSERT_ID() AS id');
        criterios.set(c.id, id);
      }

      const banco = bancos[u.id];
      if (!banco?.preguntas?.length) throw new Error(`Falta el banco de la unidad ${u.id}`);
      const activas = banco.preguntas.filter(p => p.activa !== false).length;
      const minimo = config.evaluacion.preguntasPorIntento;
      if (activas < minimo) throw new Error(`El banco de la unidad ${u.id} necesita al menos ${minimo} preguntas activas; tiene ${activas}`);
      if (oficial && activas < minimo * config.evaluacion.intentos) {
        console.warn(`Aviso: la unidad ${u.id} tiene ${activas} preguntas; con menos de ${minimo * config.evaluacion.intentos} se repetirán en el segundo intento.`);
      }
      const preguntas = new Map();
      for (const p of banco.preguntas) {
        validarPregunta(p, u.id);
        if (preguntas.has(p.id)) throw new Error(`Pregunta repetida en la unidad ${u.id}: ${p.id}`);
        await con.query(
          `INSERT INTO pregunta (unidad_id, criterio_id, clave, categoria, enunciado, contexto, opciones, correcta, explicacion, activa)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE criterio_id = VALUES(criterio_id), categoria = VALUES(categoria), enunciado = VALUES(enunciado),
             contexto = VALUES(contexto), opciones = VALUES(opciones), correcta = VALUES(correcta),
             explicacion = VALUES(explicacion), activa = VALUES(activa), id = LAST_INSERT_ID(id)`,
          [unidadId, p.criterio ? criterios.get(p.criterio) ?? null : null, p.id, p.categoria, p.enunciado,
            p.contexto ?? null, JSON.stringify(p.opciones), p.correcta, p.explicacion ?? null, p.activa !== false]);
        const [[{ id }]] = await con.query('SELECT LAST_INSERT_ID() AS id');
        preguntas.set(p.id, { ...p, dbId: id });
      }
      // Las que ya no están en el banco se conservan por los intentos anteriores, pero dejan de sortearse.
      await con.query('UPDATE pregunta SET activa = FALSE WHERE unidad_id = ? AND id NOT IN (?)', [unidadId, [...preguntas.values()].map(p => p.dbId)]);
      unidades.set(u.id, { ...u, dbId: unidadId, banco: { version: banco.version ?? 1, preguntas } });
    }
    await con.commit();
    return { cursoId, curso, unidades, oficial };
  } catch (e) {
    await con.rollback();
    throw e;
  } finally {
    con.release();
  }
}

function validarPregunta(p, unidad) {
  const ok = typeof p.id === 'string' && Array.isArray(p.opciones) && p.opciones.length >= 2 &&
    Number.isInteger(p.correcta) && p.correcta >= 0 && p.correcta < p.opciones.length;
  if (!ok) throw new Error(`Pregunta inválida en la unidad ${unidad}: ${p.id ?? '(sin id)'}`);
}
