import { crearApp } from './app.js';
import { config } from './config.js';
import { cerrarPool, obtenerPool } from './db.js';
import { leerContenido, sincronizarContenido } from './contenido.js';
import { reintentarPendientes } from './intentos.js';

const pool = obtenerPool();

// Espera a la BD (en Docker puede tardar unos segundos más que el backend).
for (let i = 1; ; i++) {
  try { await pool.query('SELECT 1'); break; } catch (e) {
    if (i >= 30) throw e;
    console.log(`Esperando la base de datos (${i})…`);
    await new Promise(r => setTimeout(r, 2000));
  }
}

const contenido = await sincronizarContenido(pool, await leerContenido(config.raizCurso, config.rutaBanco));
console.log(`Curso cargado: ${contenido.curso.titulo} · ${contenido.unidades.size} unidades`);
console.log(contenido.oficial ? 'Banco de preguntas: oficial (carpeta privada)' :
  'AVISO: banco de preguntas de PRÁCTICA. Sus respuestas son públicas; no usar para notas oficiales. Define RUTA_BANCO (docs/13-banco-seguro.md).');
if (!config.secretoSesion) console.warn('Aviso: define SECRETO_SESION en .env para que las sesiones sobrevivan a un reinicio.');

const servidor = crearApp({ pool, contenido }).listen(config.puerto, () => {
  console.log(`Backend INFOP escuchando en el puerto ${config.puerto}`);
  console.log(`Registro en Moodle: ${config.urlPublica || 'https://<tu-túnel>'}/lti/registro`);
});

const reintentos = setInterval(() => {
  reintentarPendientes(pool, contenido).catch(e => console.warn('Reintento de notas:', e.message));
}, 5 * 60 * 1000);

for (const senal of ['SIGINT', 'SIGTERM']) {
  process.on(senal, () => {
    clearInterval(reintentos);
    servidor.close(async () => {
      await cerrarPool();
      process.exit(0);
    });
  });
}
