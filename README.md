# Bioseguridad INFOP Virtual — Dashboard institucional v2.1

Proyecto piloto frontend estático. Conserva la navegación de la versión 2.0.

## Estructura del repositorio

| Carpeta | Contenido |
| --- | --- |
| Raíz (`index.html`, `unidades/`, `css/`, `js/`) | Curso publicado en GitHub Pages e incrustado en Moodle. No se mueve para no romper el enlace. |
| [`data/`](data/curso.js) | **Datos del curso** (`curso.js`) y bancos de preguntas (`banco/`). Es lo único que cambia para crear otro curso: ver el [manual del virtualizador](docs/08-manual-virtualizador.md). |
| [`docs/`](docs/README.md) | Documentación: arquitectura, flujo LTI, modelo de datos, evaluación, decisiones y ruta |
| [`backend/`](backend/README.md) | Servidor Node.js (LTI 1.3, evaluación, monitoreo). En fase 0. |

## Reglas de evaluación

8 de 10 para aprobar cada unidad, 2 intentos por cuestionario (se conserva el mejor) y 80% de la nota final para aprobar el curso. Detalle en [`docs/04-evaluacion.md`](docs/04-evaluacion.md).

## Archivos oficiales pendientes

Colocar en `assets/images/` estos archivos (con estos nombres exactos):
- `banner-bioseguridad.jpg` — banner oficial del curso.
- `gobierno-honduras.png` — logo oficial del Gobierno de Honduras.
- `infop.png` — logo oficial de INFOP.

Si faltan, la portada muestra un reemplazo tipográfico y los logos no aparecen.

## Prueba

Abrir `index.html` con Live Server. Verificar menú, portada, secciones y versión móvil.

## Limitaciones

El porcentaje es demostrativo, no está conectado con Moodle. No hay registro de calificaciones ni autenticación. El iframe, la integración Moodle y la migración `.mbz` requieren pruebas posteriores.
