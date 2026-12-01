// Configuración leída de variables de entorno. Ver .env.example.
// Las credenciales nunca se escriben en el código ni en el frontend.

const numero = (valor, porDefecto) => {
  const n = Number(valor);
  return Number.isFinite(n) ? n : porDefecto;
};

export const config = Object.freeze({
  puerto: numero(process.env.PUERTO, 3000),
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
