// Sesión del alumno dentro del curso. Va en un token firmado (no en cookies) porque el curso
// se abre en un iframe de Moodle, donde los navegadores bloquean cookies de terceros.
import crypto from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { config } from './config.js';

let secreto;
function clave() {
  if (!secreto) {
    if (!config.secretoSesion) {
      console.warn('SECRETO_SESION vacío: se usa uno temporal; las sesiones se pierden al reiniciar.');
    }
    secreto = new TextEncoder().encode(config.secretoSesion || crypto.randomBytes(32).toString('hex'));
  }
  return secreto;
}

const DURACION = '8h';

export async function firmarSesion(datos) {
  return new SignJWT(datos)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(DURACION)
    .sign(clave());
}

export async function verificarSesion(token) {
  const { payload } = await jwtVerify(token, clave(), { algorithms: ['HS256'] });
  return payload;
}

/** Middleware: exige "Authorization: Bearer <token>". */
export async function requiereSesion(req, res, next) {
  const token = req.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.status(401).json({ error: 'Sesión requerida. Abre el curso desde Moodle.' });
  try {
    req.sesion = await verificarSesion(token);
    next();
  } catch {
    res.status(401).json({ error: 'La sesión venció. Vuelve a abrir el curso desde Moodle.' });
  }
}
