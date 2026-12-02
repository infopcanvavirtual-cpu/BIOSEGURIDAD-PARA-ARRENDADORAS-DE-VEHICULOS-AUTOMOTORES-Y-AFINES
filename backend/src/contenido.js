// Carga el curso y los bancos desde data/ (los mismos archivos que usa el navegador)
// y los sincroniza con la BD. El backend califica con estos datos, no con lo que envíe el navegador.
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

/** Ejecuta data/curso.js y data/banco/*.js en un entorno aislado y devuelve los objetos. */
export async function leerContenido(raizCurso) {
  const contexto = { window: {} };
  vm.createContext(contexto);
  const ejecutar = async (archivo) => {
    const codigo = await fs.readFile(archivo, 'utf8');
    vm.runInContext(codigo, contexto, { filename: archivo, timeout: 1000 });
  };
  await ejecutar(path.join(raizCurso, 'data', 'curso.js'));
  const curso = contexto.window.INFOP_CURSO;
  if (!curso?.unidades?.length) throw new Error('data/curso.js no define INFOP_CURSO con unidades');
  for (const u of curso.unidades) {
    await ejecutar(path.join(raizCurso, 'data', 'banco', `und-${u.id}.js`));
  }
  const bancos = contexto.window.INFOP_BANCOS ?? {};
  // Copia simple para soltar referencias al contexto aislado.
  return JSON.parse(JSON.stringify({ curso, bancos }));
}

/**
 * Guarda curso, unidades, criterios y preguntas en la BD (crea o actualiza).
 * Devuelve el contenido con los ids de la BD para usarlo al calificar.
 */
export async function sincronizarContenido(pool, { curso, bancos }) {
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
      const preguntas = new Map();
      for (const p of banco.preguntas) {
        validarPregunta(p, u.id);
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
      unidades.set(u.id, { ...u, dbId: unidadId, banco: { version: banco.version ?? 1, preguntas } });
    }
    await con.commit();
    return { cursoId, curso, unidades };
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
