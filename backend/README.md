# Backend INFOP Virtual

Servidor Node.js de la plataforma de cursos: integración LTI 1.3 con Moodle, evaluación con banco
de preguntas y datos para el panel de monitoreo. Arquitectura en [`../docs/01-arquitectura.md`](../docs/01-arquitectura.md).

Estado: **fase 0**. Arranca, se conecta a la BD y responde `/salud`. Las rutas LTI, de evaluación y del
panel llegan en las fases 2 a 4.

## Requisitos

- Docker Desktop (recomendado), o
- Node.js 20+ y un MariaDB 10.11+ propio.

## Arrancar con Docker

```bash
cd backend
cp .env.example .env      # cambiar las claves
docker compose up --build
```

- Backend: http://localhost:3000/salud → `{"estado":"ok","bd":"ok"}`
- MariaDB: `localhost:3307` (se puede abrir con HeidiSQL). El esquema se crea solo la primera vez.

## Arrancar sin Docker

```bash
cd backend
npm install
# crear la BD y ejecutar db/esquema.sql en MariaDB
DB_USUARIO=... DB_CLAVE=... npm run dev
```

## Pruebas

```bash
npm test
```

## Estructura

| Ruta | Contenido |
| --- | --- |
| `src/server.js` | Punto de entrada |
| `src/app.js` | Rutas HTTP |
| `src/config.js` | Configuración desde variables de entorno y reglas de evaluación |
| `src/calificacion.js` | Cálculo de nota: 8/10 por unidad, 2 intentos, 80% del curso |
| `src/db.js` | Conexión a MariaDB |
| `db/esquema.sql` | Tablas de la BD propia |
| `test/` | Pruebas con el ejecutor nativo de Node |
