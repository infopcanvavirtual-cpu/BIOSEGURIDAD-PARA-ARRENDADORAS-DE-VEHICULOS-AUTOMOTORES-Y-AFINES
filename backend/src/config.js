// Configuración leída de variables de entorno. Ver .env.example.
// Las credenciales nunca se escriben en el código ni en el frontend.
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const numero = (valor, porDefecto) => {
  const n = Number(valor);
  return Number.isFinite(n) && valor !== '' && valor !== undefined ? n : porDefecto;
};

/** "3067:45210, 3068:45300" -> Map { '3067' => 45210, '3068' => 45300 } */
export function leerActividades(texto = '') {
  const mapa = new Map();
  for (const par of texto.split(',').map(s => s.trim()).filter(Boolean)) {
    const m = par.match(/^(\d+)\s*:\s*(\d+)$/);
    if (!m) throw new Error(`MOODLE_NOTAS_ACTIVIDADES: "${par}" debe tener la forma curso:actividad, por ejemplo 3067:45210`);
    mapa.set(m[1], Number(m[2]));
  }
  return mapa;
}

const aqui = path.dirname(fileURLToPath(import.meta.url));

export const config = Object.freeze({
  puerto: numero(process.env.PUERTO, 3000),
  // Dirección pública con HTTPS (la del túnel o del servidor). Si se deja vacía, se toma
  // del encabezado Host de cada petición, lo que sirve con un túnel de Cloudflare.
  urlPublica: (process.env.URL_PUBLICA ?? '').replace(/\/+$/, ''),
  // Secreto para firmar la sesión del alumno. Obligatorio en producción.
  secretoSesion: process.env.SECRETO_SESION ?? '',
  // Carpeta con el curso (index.html, css, js, data, unidades, assets).
  raizCurso: path.resolve(process.env.RAIZ_CURSO ?? path.resolve(aqui, '..', '..')),
  // Carpeta privada con el banco oficial (und-01.json, und-02.json…). Nunca va en el repositorio público.
  // Si se deja vacía se usa data/banco, que es público y solo sirve para pruebas.
  rutaBanco: process.env.RUTA_BANCO ? path.resolve(process.env.RUTA_BANCO) : '',
  // Token de servicio web de Moodle, solo lectura, para leer el grupo (sección) del alumno. Opcional.
  moodleWsToken: process.env.MOODLE_WS_TOKEN ?? '',
  // Plan B: envío de la nota por servicio web, para servidores que bloquean la cabecera Authorization.
  // Si hay token y el curso está en la lista, la nota va por aquí; si no, por LTI (AGS). Ver docs/12-plan-b.md.
  moodleNotasToken: process.env.MOODLE_NOTAS_TOKEN ?? '',
  // Lista "curso:actividad" separada por comas. Ej.: 3067:45210
  moodleNotasActividades: leerActividades(process.env.MOODLE_NOTAS_ACTIVIDADES),
  // Direcciones de Moodle que pueden registrarse (separadas por coma). Evita que un sitio ajeno
  // se registre por su cuenta. Ej.: https://moodle.infop.hn,https://virtual.infop.hn
  moodlePermitidos: (process.env.MOODLE_PERMITIDOS ?? '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean),
  db: Object.freeze({
    host: process.env.DB_HOST ?? 'localhost',
    port: numero(process.env.DB_PUERTO, 3306),
    database: process.env.DB_NOMBRE ?? 'infop_cursos',
    user: process.env.DB_USUARIO ?? 'infop',
    password: process.env.DB_CLAVE ?? '',
  }),
  evaluacion: Object.freeze({
    preguntasPorIntento: 10,
    aprobarUnidad: 8,
    intentos: 2,
    aprobarCurso: 80,
  }),
});
