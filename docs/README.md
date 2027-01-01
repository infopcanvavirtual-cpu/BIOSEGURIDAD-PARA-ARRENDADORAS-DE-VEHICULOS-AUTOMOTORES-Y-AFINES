# Documentación del proyecto

Plataforma de cursos multiplataforma de INFOP Virtual, integrada con Moodle por LTI 1.3.
Bioseguridad es el curso piloto de la plantilla maestra.

| Documento | Contenido |
| --- | --- |
| [01 · Arquitectura](01-arquitectura.md) | Piezas del sistema y cómo se comunican |
| [02 · Flujo LTI](02-flujo-lti.md) | Desde que el alumno abre el curso hasta que la nota llega a Moodle |
| [03 · Modelo de datos](03-modelo-datos.md) | Tablas de la BD propia |
| [04 · Evaluación](04-evaluacion.md) | Banco de preguntas, intentos y cálculo de la nota |
| [05 · Formato del curso](05-formato-curso.md) | Cómo una curricular se convierte en un curso |
| [06 · Decisiones](06-decisiones.md) | Decisiones técnicas tomadas y por qué |
| [07 · Ruta](07-ruta.md) | Fases de implementación |
| [08 · Manual del virtualizador](08-manual-virtualizador.md) | Cómo crear un curso nuevo con la plantilla maestra |
| [09 · Instalación de pruebas](09-instalacion-pruebas.md) | Backend con Docker, túnel de Cloudflare y registro en Moodle |
| [10 · Guía con Max y rediseño](10-guia-con-max.md) | Interfaz 2027: guía-juego, terreno y personalización para otros cursos |
| [11 · Prueba de notas en Moodle](11-prueba-notas-moodle.md) | Resultado del envío de calificaciones y pendientes para producción |
| [12 · Plan B](12-plan-b.md) | Enviar la nota por servicio web cuando el servidor bloquea la cabecera `Authorization` |
| [13 · Banco seguro](13-banco-seguro.md) | Preguntas oficiales fuera del repositorio y sorteo en el servidor |

Los diagramas están escritos en [Mermaid](https://mermaid.js.org/): GitHub los dibuja
directamente al abrir cada archivo. Para editarlos se cambia el texto del bloque `mermaid`.

## Manuales (se escriben en las fases siguientes)

- Manual del usuario del panel: consultar reportes por promoción, sección y alumno.
