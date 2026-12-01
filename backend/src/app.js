import express from 'express';
import { obtenerPool } from './db.js';

export function crearApp({ pool = obtenerPool() } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // Estado del servicio y de la BD. Lo usa Docker y el monitoreo del servidor.
  app.get('/salud', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ estado: 'ok', bd: 'ok' });
    } catch {
      res.status(503).json({ estado: 'degradado', bd: 'sin conexión' });
    }
  });

  // Fase 2: rutas LTI (/lti/login, /lti/launch, /lti/jwks).
  // Fase 3: rutas de evaluación (/api/intentos) y registro de actividad (/api/eventos).
  // Fase 4: panel de monitoreo (/panel).

  app.use((_req, res) => res.status(404).json({ error: 'No encontrado' }));
  return app;
}
