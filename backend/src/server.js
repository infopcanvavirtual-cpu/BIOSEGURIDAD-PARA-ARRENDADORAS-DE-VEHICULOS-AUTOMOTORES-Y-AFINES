import { crearApp } from './app.js';
import { config } from './config.js';
import { cerrarPool } from './db.js';

const servidor = crearApp().listen(config.puerto, () => {
  console.log(`Backend INFOP escuchando en el puerto ${config.puerto}`);
});

for (const senal of ['SIGINT', 'SIGTERM']) {
  process.on(senal, () => {
    servidor.close(async () => {
      await cerrarPool();
      process.exit(0);
    });
  });
}
