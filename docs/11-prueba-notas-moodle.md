# 11 · Prueba de envío de calificaciones a Moodle

Prueba de la rama `version-2027-max`, hecha el 1 de enero de 2027. Confirma que el rediseño no afecta el envío de la nota.

**Resultado: la nota llega al libro de calificaciones en un Moodle 4.5.8 de prueba. Falta repetirla en `plataformavirtual.infop.hn`.**

## Entorno

| Pieza | Versión usada |
| --- | --- |
| Moodle | 4.5.8 (Build 20251208), código oficial, instalación nueva y local |
| Base de datos | MariaDB 10.11 |
| Backend | El de este repositorio, sin cambios, con Node.js 22 |
| Registro | Dinámico, LTI 1.3 (`/lti/registro`) |
| Actividad | Herramienta externa, máxima 100, para aprobar 80 |
| Usuario | Alumna ficticia con rol estudiante |

## Recorrido y resultados

La alumna abrió el curso desde la actividad de Moodle y respondió los cuestionarios en la interfaz nueva.

| Intento | Aciertos | Nota esperada | Nota en Moodle |
| --- | --- | --- | --- |
| Unidad 01, intento 1 | 7 de 10 | 23.33 | 23.33 |
| Unidad 01, intento 2 | 10 de 10 | 33.33 | 33.33 |
| Unidad 02, intento 1 | 9 de 10 | 63.33 | 63.33 |
| Unidad 03, intento 1 | 8 de 10 | 90.00 | 90.00 (aprobado) |

También se comprobó:

- El curso abre dentro de Moodle, sin pestaña nueva, y Max saluda por el nombre del alumno.
- Se conserva el mejor intento de la unidad.
- Los 4 envíos quedaron con estado `enviado` y 0 reintentos en la tabla `envio_nota`.
- Las 11 pruebas automáticas del backend pasan (`npm test`, con `TEST_DB_NOMBRE`).

![La guía de Max dentro de Moodle](img/moodle-guia.webp)
![La arrendadora de Max dentro de Moodle](img/moodle-arrendadora.webp)
![Libro de calificaciones de Moodle](img/moodle-calificaciones.webp)

## Lo que falta para producción

1. **Cabecera `Authorization`.** El servidor de INFOP no la entrega a Moodle; por eso el registro falló en diciembre de 2026 con `missing_registration_token`. El administrador debe habilitarla (en Apache, `CGIPassAuth On`).
2. **Servidor del backend.** Debe estar en línea y con HTTPS. Para una demostración sirve el túnel del [documento 09](09-instalacion-pruebas.md).
3. **El envío por servicio web (plan B)** no está en este repositorio. Si se va a usar mientras se corrige el punto 1, hay que agregarlo a esta rama y probarlo.
4. El visor que carga el curso desde GitHub Pages **no envía notas**: no pasa por el backend. Para enviarlas, el curso debe abrirse desde la actividad «Herramienta externa».

## Cómo repetirla

Sigue el [documento 09](09-instalacion-pruebas.md) con esta rama. En un Moodle local, deja vacíos «Hosts bloqueados de cURL» y «Puertos permitidos de cURL» (Administración del sitio → Seguridad HTTP); si no, Moodle rechaza las direcciones `localhost`.
