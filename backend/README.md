# Backend INFOP Virtual

Servidor Node.js de la plataforma de cursos: integración LTI 1.3 con Moodle, evaluación con banco
de preguntas y datos para el panel de monitoreo. Arquitectura en [`../docs/01-arquitectura.md`](../docs/01-arquitectura.md).

Estado: **fase 2**. Se conecta con Moodle por LTI 1.3 (registro dinámico), sirve el curso en `/curso`,
califica los intentos en el servidor y envía la nota final a Moodle. Guía paso a paso:
[`../docs/09-instalacion-pruebas.md`](../docs/09-instalacion-pruebas.md).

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
- Si ya habías arrancado la fase 0, borra la BD anterior para que tome el esquema nuevo: `docker compose down -v`.

## Arrancar sin Docker

```bash
cd backend
npm install
# crear la BD y ejecutar db/esquema.sql en MariaDB
DB_USUARIO=... DB_CLAVE=... npm run dev
```

## Pruebas

```bash
npm test                                                     # pruebas sin BD
TEST_DB_NOMBRE=infop_test DB_USUARIO=... DB_CLAVE=... npm test # + flujo LTI completo con un Moodle simulado
```

La prueba de integración crea y borra la BD indicada en `TEST_DB_NOMBRE`: usa una BD exclusiva para pruebas.

## Estructura

| Ruta | Contenido |
| --- | --- |
| `src/server.js` | Punto de entrada |
| `src/app.js` | Rutas HTTP |
| `src/config.js` | Configuración desde variables de entorno y reglas de evaluación |
| `src/calificacion.js` | Cálculo de nota: 8/10 por unidad, 2 intentos, 80% del curso |
| `src/contenido.js` | Lee `data/curso.js` y los bancos y los guarda en la BD |
| `src/intentos.js` | Califica intentos, aplica reglas y envía la nota |
| `src/lti/` | LTI 1.3: registro, inicio de sesión, lanzamiento, claves y envío de notas (AGS) |
| `src/sesion.js` | Token de sesión del alumno |
| `src/moodle.js` | Servicios web opcionales: leer el grupo (sección) y enviar la nota (plan B) |
| `src/registrar.js` | Registro manual de un Moodle ([plan B](../docs/12-plan-b.md)) |
| `src/db.js` | Conexión a MariaDB |
| `db/esquema.sql` | Tablas de la BD propia |
| `test/` | Pruebas con el ejecutor nativo de Node |
