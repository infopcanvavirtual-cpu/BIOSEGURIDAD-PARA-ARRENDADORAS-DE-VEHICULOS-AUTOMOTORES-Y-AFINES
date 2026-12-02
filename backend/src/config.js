// Configuración leída de variables de entorno. Ver .env.example.
// Las credenciales nunca se escriben en el código ni en el frontend.
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const numero = (valor, porDefecto) => {
  const n = Number(valor);
  return Number.isFinite(n) && valor !== '' && valor !== undefined ? n : porDefecto;
};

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
  // Token de servicio web de Moodle, solo lectura, para leer el grupo (sección) del alumno. Opcional.
  moodleWsToken: process.env.MOODLE_WS_TOKEN ?? '',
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
