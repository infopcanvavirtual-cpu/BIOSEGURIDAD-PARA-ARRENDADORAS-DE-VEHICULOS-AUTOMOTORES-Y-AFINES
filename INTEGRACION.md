# Contrato de intentos de Bioseguridad

Versión 1. El sitio funciona sin backend. Solo finalizar un cuestionario crea un intento. Cada unidad tiene cuatro actividades de avance y un cuestionario calificable. La nota provisional es 100 × suma de los mejores aciertos por unidad / 30. Se redondea únicamente para mostrarla.

El futuro adaptador puede leer INFOPProgress.pendingAttempts() al iniciar y escuchar el evento infop:quiz-attempt al finalizar un intento. Cada registro local incluye courseId, unitId, assessmentId, bankVersion, attemptId, finishedAt, responses, correctCount, questionCount y syncStatus. Cada respuesta lleva questionId (por ejemplo u02-q1) y choice (índice desde cero). Para la versión 1, las preguntas y opciones siguen el orden de QUESTIONS en el cuestionario correspondiente. Un cambio de orden o contenido requiere una nueva versión del banco.

La próxima integración debe identificar al participante mediante una sesión autenticada, asociar curso y cuestionario al identificador real de Moodle y validar en el servidor la versión, las diez respuestas y las opciones. El servidor debe calcular los aciertos con su banco oficial, aplicar la política de intentos y registrar la nota en Moodle. correctCount y finishedAt son datos locales provisionales. Las credenciales de Moodle pertenecen al servidor.

Use attemptId como clave de idempotencia vinculada al participante y cuestionario autenticados. Conserve el acuse de Moodle antes de confirmar el envío y permita reintentar fallos. El prototipo no identifica al usuario ni transmite datos. En un navegador compartido se comparte el estado local; no importar intentos históricos como evidencia autenticada. Los registros antiguos de finalización de la Unidad 1 conservan el avance y no generan una nota retroactiva.

## Revisión 2026-11-30
Aprobación por unidad: 7/10. El mejor intento se conserva; un intento reprobado no completa la evaluación. Las unidades posteriores requieren aprobar todas las anteriores. El progreso de recursos sigue separado de la nota (100/3 por unidad). El bloqueo local es únicamente de interfaz y no constituye autorización segura; Moodle deberá verificar identidad, intentos, nota y permisos en servidor. No publicar claves de servicio en el frontend.

## Revisión 2026-12-01
Aprobación por unidad: 8/10 (80%). La nota final del curso se aprueba con 80% (24 de 30 aciertos); aprobar las tres unidades garantiza aprobar el curso. Cada cuestionario permite 2 intentos y se conserva el mejor. Los límites se aplican en la interfaz (`INFOPProgress.PASS`, `INFOPProgress.MAX_ATTEMPTS`, `attemptsLeft()`), pero no son una restricción segura: el backend deberá aplicar la misma política en el servidor. Los intentos guardados antes de esta revisión cuentan para el límite, y una unidad aprobada antes con 7/10 queda como no aprobada.

## Revisión 2026-12-01 (fase 1)
Las preguntas salen de `data/banco/und-XX.js` (versión 2 del banco). Cada respuesta del registro lleva el `questionId` real del banco (por ejemplo `u01-p03`) y `choice` es el índice de la opción en el orden original del banco, aunque en pantalla se mostraran barajadas. `bankVersion` toma la versión del banco. Los intentos de la versión 1 (ids `u01-q1`…) siguen siendo válidos para el avance.

## Revisión 2027-01-01 (banco seguro)
Con sesión de Moodle, el servidor crea el intento (`POST /api/evaluaciones/:unidad`) y genera el `attemptId`. `POST /api/intentos` recibe `{ attemptId, responses }`, donde `responses` es la lista de posiciones elegidas en el orden mostrado. En los registros locales, `choice` pasa a ser la posición mostrada, no el índice original. El avance del servidor manda sobre el local. Ver `docs/13-banco-seguro.md`.
