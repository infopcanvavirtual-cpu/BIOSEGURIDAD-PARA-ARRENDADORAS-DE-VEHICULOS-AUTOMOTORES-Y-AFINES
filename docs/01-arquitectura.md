# 01 · Arquitectura

Moodle solo abre el curso y guarda la nota final. El contenido, la evaluación y el seguimiento
viven en un backend propio en Node.js con su propia base de datos, para no cargar Moodle.

```mermaid
flowchart LR
    subgraph Moodle["Moodle 4.5 (INFOP)"]
        A[Curso = promoción<br/>Grupo = sección]
        B[Actividad Herramienta externa<br/>LTI 1.3]
        C[Libro de calificaciones]
    end

    subgraph Backend["Backend Node.js"]
        D[Módulo LTI<br/>inicio de sesión y nota]
        E[Servidor del curso<br/>plantilla maestra]
        F[Motor de evaluación<br/>banco, intentos, calificación]
        G[Registro de actividad]
        H[Panel de monitoreo<br/>reportes y estadísticas]
    end

    I[(BD propia<br/>MariaDB)]
    Alumno((Alumno)) --> B
    B -- "lanzamiento LTI (identidad firmada)" --> D
    D --> E
    E --> F
    E --> G
    F --> I
    G --> I
    H --> I
    D -- "nota (AGS)" --> C
    D -- "grupos (servicio web, solo lectura)" --> A
    Coordinador((Coordinación)) --> H
```

## Piezas

| Pieza | Responsabilidad |
| --- | --- |
| Moodle | Matrícula, grupos (secciones) y libro de calificaciones. No guarda archivos del curso. |
| Módulo LTI | Valida el lanzamiento firmado de Moodle, crea la sesión del alumno y envía la nota por AGS. |
| Servidor del curso | Entrega la plantilla maestra con los datos de cada curso. |
| Motor de evaluación | Sortea preguntas del banco, aplica 8/10 y 2 intentos, califica en el servidor. |
| Registro de actividad | Guarda avance por actividad, tiempos e intentos. |
| Panel de monitoreo | Reportes en tiempo real por promoción, sección, unidad y criterio. |
| BD propia | MariaDB, igual que Moodle, para que el equipo use las mismas herramientas (HeidiSQL). |

## Reglas

- La BD de Moodle no se modifica nunca desde el backend. Todo pasa por LTI o por los servicios web.
- Las respuestas correctas del banco nunca se envían al navegador.
- Las credenciales de Moodle (claves LTI, token del servicio web) viven solo en el servidor.
- El backend se empaqueta en Docker para correr igual en un servidor de INFOP, un VPS o la nube.

## Instancias de Moodle

| Instancia | Versión | Uso |
| --- | --- | --- |
| Creación de cursos | 4.5.8+ | Pruebas y construcción |
| Despliegue a participantes | 4.5.1+ | Producción. Conviene actualizarla a la misma 4.5.x. |

La herramienta LTI se registra por separado en cada instancia; el backend las distingue por su `issuer`.
