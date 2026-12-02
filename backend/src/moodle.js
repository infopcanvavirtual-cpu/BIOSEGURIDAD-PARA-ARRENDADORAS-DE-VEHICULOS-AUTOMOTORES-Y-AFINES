// Consultas de solo lectura a los servicios web de Moodle (opcional).
// Se usa para saber en qué grupo (sección) está el alumno; el lanzamiento LTI no lo trae.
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
