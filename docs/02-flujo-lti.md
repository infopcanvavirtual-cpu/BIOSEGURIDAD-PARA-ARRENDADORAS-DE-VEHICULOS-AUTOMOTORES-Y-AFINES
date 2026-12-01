# 02 · Flujo LTI 1.3

El alumno nunca se registra: Moodle le dice al backend quién es mediante un mensaje firmado.
La nota vuelve a Moodle con el servicio AGS (Assignment and Grade Services).

```mermaid
sequenceDiagram
    autonumber
    actor A as Alumno
    participant M as Moodle
    participant B as Backend
    participant D as BD propia

    A->>M: Abre la actividad del curso
    M->>B: Inicio de sesión OIDC (issuer, login_hint)
    B->>M: Solicitud de autenticación (state, nonce)
    M->>B: id_token firmado (alumno, curso, rol, URL de la nota)
    B->>M: Descarga las claves públicas (JWKS) y verifica la firma
    B->>D: Crea o actualiza participante y promoción
    B->>M: Consulta el grupo del alumno (servicio web)
    B->>D: Guarda la sección
    B-->>A: Muestra el curso dentro de Moodle

    A->>B: Inicia el cuestionario
    B->>D: Sortea 10 preguntas y registra el intento
    B-->>A: Envía preguntas sin respuestas correctas
    A->>B: Envía sus elecciones
    B->>D: Califica y guarda el resultado
    B->>M: Pide un token de acceso (client_credentials)
    B->>M: Envía la nota final del curso (0 a 100)
    M-->>B: Acuse de recibo
    B->>D: Registra el envío
    B-->>A: Muestra resultado e intentos restantes
```

## Datos que llegan en el lanzamiento

| Dato | Para qué se usa |
| --- | --- |
| `sub` | Identificador del alumno en Moodle |
| `name`, `email` | Nombre y correo para los reportes |
| `context.id` | Curso de Moodle = promoción |
| `roles` | Alumno o docente (el docente ve el panel) |
| `endpoint.lineitem` | Dónde enviar la nota de ese curso |

La sección no viene en el lanzamiento: el backend la consulta con
`core_group_get_course_user_groups` usando un token de servicio web de solo lectura.

## Envío de la nota

- Se envía la **nota final del curso**: mejor resultado de cada unidad × 100 / 30.
- Se envía después de cada intento finalizado, para que Moodle siempre tenga el último valor.
- `attemptId` es la clave de idempotencia: un reintento de envío no duplica la nota.
- Si Moodle no responde, el envío queda pendiente y se reintenta.

## Configuración en Moodle (por instancia)

1. Administración del sitio → Plugins → Módulos de actividad → Herramienta externa → Gestionar herramientas.
2. Registrar la herramienta con versión LTI 1.3, URL de inicio de sesión, URL de lanzamiento y URL de claves públicas del backend.
3. Activar "Servicios de calificación: usar este servicio para sincronizar calificaciones".
4. En cada curso (promoción), agregar la actividad y fijar la calificación para aprobar en 80.

Los valores exactos de las URL se completan cuando exista el servidor.
