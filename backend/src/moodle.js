// Servicios web de Moodle (opcionales). El token viaja en el cuerpo o la consulta, no en la cabecera Authorization.
//
// gruposDelAlumno: solo lectura. Se usa para saber en qué grupo (sección) está el alumno; el lanzamiento LTI no lo trae.
import { config } from './config.js';

export async function gruposDelAlumno(urlMoodle, cursoId, usuarioId, { fetchImpl = fetch, token = config.moodleWsToken } = {}) {
  if (!token) return [];
  const url = new URL('/webservice/rest/server.php', urlMoodle.replace(/\/?$/, '/'));
  url.search = new URLSearchParams({
    wstoken: token,
    wsfunction: 'core_group_get_course_user_groups',
    moodlewsrestformat: 'json',
    courseid: String(cursoId),
    userid: String(usuarioId),
  }).toString();
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(4000) });
  const datos = await res.json();
  if (datos?.exception) throw new Error(`Moodle: ${datos.message}`);
  return (datos.groups ?? []).map(g => ({ id: String(g.id), nombre: g.name }));
}

/**
 * Plan B: escribe la nota (0 a 100) con core_grades_update_grades.
 * actividadId es el número que aparece en la dirección de la actividad: mod/lti/view.php?id=NÚMERO.
 */
export async function enviarNotaPorServicioWeb(urlMoodle, { cursoId, actividadId, usuarioId, nota }, { fetchImpl = fetch, token = config.moodleNotasToken } = {}) {
  const res = await fetchImpl(new URL('webservice/rest/server.php', urlMoodle.replace(/\/?$/, '/')), {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      wstoken: token,
      wsfunction: 'core_grades_update_grades',
      moodlewsrestformat: 'json',
      source: 'infop-cursos',
      courseid: String(cursoId),
      component: 'mod_lti',
      activityid: String(actividadId),
      itemnumber: '0',
      'grades[0][studentid]': String(usuarioId),
      'grades[0][grade]': String(nota),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const texto = await res.text();
  if (!res.ok) throw new Error(`Moodle rechazó la nota (${res.status}): ${texto.slice(0, 300)}`);
  let datos;
  try { datos = JSON.parse(texto); } catch { throw new Error(`Respuesta inesperada de Moodle: ${texto.slice(0, 200)}`); }
  if (datos?.exception) throw new Error(`Moodle rechazó la nota: ${datos.errorcode ?? ''} ${datos.message ?? ''}`.trim());
  if (datos !== 0) throw new Error(`Moodle no guardó la nota (código ${texto.slice(0, 50)}).`); // 0 = GRADE_UPDATE_OK
  return 'servicio-web: ok';
}
