# Bioseguridad INFOP Virtual — versión 2027 con Max

Proyecto piloto. Incluye a Max, la mascota del INFOP: una guía-juego para quien lleva un curso virtual por primera vez y «La arrendadora de Max», que se construye con el avance. Ver [`docs/10-guia-con-max.md`](docs/10-guia-con-max.md).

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

Logos de INFOP Virtual ya incluidos: `assets/images/infop.png` (color) e `infop-blanco.png` (modo oscuro).

Mascota: `assets/max/` (16 poses optimizadas del paquete oficial).

## Prueba

Abrir `index.html` con Live Server. Verificar menú, portada, secciones y versión móvil.

## Limitaciones

El avance se guarda en el navegador. La nota solo llega a Moodle cuando el curso se abre desde la actividad «Herramienta externa», a través del backend: ver [`docs/11-prueba-notas-moodle.md`](docs/11-prueba-notas-moodle.md). Abierto desde GitHub Pages, no registra calificaciones.
