# 06 · Decisiones

Registro breve de decisiones. Una decisión nueva se agrega al final; una que cambia se marca
como reemplazada en lugar de borrarse.

| # | Fecha | Decisión | Motivo |
| --- | --- | --- | --- |
| 1 | 2026-12-01 | Integración con Moodle por **LTI 1.3 + AGS** | Identifica al alumno sin registro y envía la nota al libro de calificaciones. Moodle 4.5 ya trae el módulo y el servicio de calificaciones. |
| 2 | 2026-12-01 | No escribir en la BD de Moodle | Rompe caché, recálculo de notas y actualizaciones. Solo lectura para pruebas. |
| 3 | 2026-12-01 | Backend en **Node.js** | Mismo lenguaje que el curso; librerías maduras de LTI 1.3; buen manejo de muchas conexiones y del panel en tiempo real. |
| 4 | 2026-12-01 | BD propia en **MariaDB** | Misma tecnología que Moodle; el equipo ya usa HeidiSQL. |
| 5 | 2026-12-01 | Backend en **Docker** | El servidor aún no está definido; Docker corre igual en INFOP, VPS o nube. |
| 6 | 2026-12-01 | Aprobación: **8/10 por unidad, 80% del curso** | Aprobar todas las unidades equivale a aprobar el curso. |
| 7 | 2026-12-01 | **2 intentos**, se conserva el mejor | Definido por coordinación. |
| 8 | 2026-12-01 | **Banco de preguntas** calificado en el servidor | Evita que las respuestas estén en el HTML y que los intentos se repitan. |
| 9 | 2026-12-01 | Promoción = curso de Moodle; sección = grupo | Así se organiza hoy INFOP. El backend lee los grupos con un token de solo lectura. |
| 10 | 2026-12-01 | El curso sigue publicado en GitHub Pages desde la raíz | No mover archivos para no romper el enlace que ya está incrustado en Moodle. El backend y la documentación van en carpetas nuevas. |
| 11 | 2026-12-02 | LTI 1.3 implementado con la librería `jose`, sin `ltijs` | `ltijs` exige MongoDB; con `jose` todo queda en MariaDB y el código es corto y auditable. |
| 12 | 2026-12-02 | Registro dinámico de la herramienta | El administrador de Moodle pega una URL en lugar de copiar 6 valores a mano. |
| 13 | 2026-12-02 | Estado OIDC en la BD y sesión con token, sin cookies | El curso se abre en un iframe de Moodle, donde se bloquean las cookies de terceros. |
| 14 | 2026-12-02 | El backend sirve el curso en `/curso` | El curso y la API quedan en el mismo dominio; GitHub Pages sigue funcionando sin backend. |
| 15 | 2026-12-02 | Se envía a Moodle la nota final del curso (0–100) en una sola columna | Moodle muestra una nota y la regla de aprobación (80) se configura en la actividad. |
