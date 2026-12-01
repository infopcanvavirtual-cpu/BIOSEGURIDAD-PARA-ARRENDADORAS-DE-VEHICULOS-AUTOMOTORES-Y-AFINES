# 04 · Evaluación

La única actividad calificable de cada unidad es su cuestionario. Cada intento sortea preguntas
de un banco, el servidor califica y la nota final del curso se envía a Moodle.

## Reglas

| Regla | Valor |
| --- | --- |
| Preguntas por intento | 10, de selección única |
| Aprobación por unidad | 8 de 10 (80%) |
| Intentos por cuestionario | 2 |
| Resultado que cuenta | El mejor de los 2 intentos |
| Desbloqueo | Una unidad se abre al aprobar la anterior |
| Nota final del curso | Suma de los mejores aciertos de cada unidad × 100 / 30 |
| Aprobación del curso | 80 de 100 (24 de 30 aciertos) |

Como cada unidad exige 8 de 10, aprobar las tres unidades garantiza aprobar el curso.

## Flujo de un intento

```mermaid
flowchart TD
    A[Alumno abre el cuestionario] --> B{¿Unidad anterior aprobada?}
    B -- No --> X[Unidad bloqueada]
    B -- Sí --> C{¿Le quedan intentos?}
    C -- No --> Y[Muestra mejor resultado<br/>sin nuevo intento]
    C -- Sí --> D[Servidor sortea 10 preguntas<br/>una por categoría, opciones barajadas]
    D --> E[Alumno responde y envía]
    E --> F[Servidor califica con el banco oficial]
    F --> G[Guarda intento y actualiza el mejor resultado]
    G --> H[Envía nota final del curso a Moodle]
    H --> I{¿8 o más aciertos?}
    I -- Sí --> J[Unidad aprobada<br/>se desbloquea la siguiente]
    I -- No --> K{¿Queda un intento?}
    K -- Sí --> L[Puede reintentar]
    K -- No --> M[Unidad no aprobada]
```

## Banco de preguntas

- Unas 30 preguntas por unidad: 3 por cada una de las 10 categorías.
- Cada pregunta se etiqueta con el criterio de evaluación de la curricular que mide.
- El sorteo toma una pregunta por categoría; si una categoría no tiene suficientes, completa con otras.
- Las opciones se barajan en cada intento.
- Cambiar una pregunta usada crea una nueva versión; la anterior queda inactiva.

## Estado actual (versión estática)

Mientras no existe el backend, el curso aplica 8/10 y 2 intentos en el navegador
(`js/progress.js`) y sortea las preguntas del banco en el navegador (`js/evaluacion.js`).
Las respuestas correctas solo se muestran al aprobar o al agotar los intentos. Ese control se puede saltar borrando los datos del navegador y las respuestas
correctas están en el HTML: sirve para probar la experiencia, no como evaluación oficial.

## Pendiente de decidir

Si un alumno agota sus 2 intentos sin aprobar: ¿queda reprobado o el instructor puede habilitarle otro?
