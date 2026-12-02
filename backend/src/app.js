import path from 'node:path';
import express from 'express';
import { obtenerPool } from './db.js';
import { rutasLti } from './lti/rutas.js';
import { requiereSesion } from './sesion.js';
import { registrarIntento, progresoDe, ErrorIntento } from './intentos.js';
import { config } from './config.js';

// Carpetas del curso que se publican. Nada más del repositorio (backend, docs, .env) se sirve.
const PUBLICO = ['index.html', 'css', 'js', 'data', 'unidades', 'assets'];

export function crearApp({ pool = obtenerPool(), contenido, fetchImpl = fetch, raizCurso = config.raizCurso } = {}) {
  raizCurso = path.resolve(raizCurso);
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true); // detrás del túnel de Cloudflare o de un proxy con HTTPS

  // Estado del servicio y de la BD. Lo usa Docker y el monitoreo del servidor.
  app.get('/salud', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ estado: 'ok', bd: 'ok' });
    } catch {
      res.status(503).json({ estado: 'degradado', bd: 'sin conexión' });
    }
  });

  if (contenido) {
    app.use('/lti', rutasLti({ pool, contenido, fetchImpl }));

    const api = express.Router();
    api.use(express.json({ limit: '32kb' }));
    api.use(requiereSesion);
    api.get('/sesion', async (req, res, next) => {
      try {
        res.json({ nombre: req.sesion.nombre, rol: req.sesion.rol, notaEnMoodle: req.sesion.nota, ...(await progresoDe(pool, contenido, req.sesion.m)) });
      } catch (e) { next(e); }
    });
    api.post('/intentos', async (req, res, next) => {
      try { res.json(await registrarIntento(pool, contenido, req.sesion, req.body, { fetchImpl })); }
      catch (e) { e instanceof ErrorIntento ? res.status(e.estado).json({ error: e.message }) : next(e); }
    });
    app.use('/api', api);

    // El curso: mismas páginas que en GitHub Pages.
    const curso = express.Router();
    for (const nombre of PUBLICO) {
      const ruta = path.join(raizCurso, nombre);
      if (nombre.includes('.')) curso.get('/' + nombre, (_req, res) => res.sendFile(ruta));
      else curso.use('/' + nombre, express.static(ruta, { dotfiles: 'deny', index: false, maxAge: '5m' }));
    }
    curso.get('/', (_req, res) => res.redirect('index.html'));
    app.use('/curso', curso);
  }

  app.use((_req, res) => res.status(404).json({ error: 'No encontrado' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Error interno' });
  });
  return app;
}
