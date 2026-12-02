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

## Rutas del backend

| Ruta | Para qué |
| --- | --- |
| `GET /lti/registro` | Registro dinámico: el administrador pega esta URL en Moodle y la herramienta queda configurada sola |
| `GET·POST /lti/login` | Inicio de sesión OIDC |
| `POST /lti/launch` | Lanzamiento: verifica la firma de Moodle y abre el curso |
| `GET /lti/jwks` | Clave pública de la herramienta (Moodle la usa para verificar la petición de token) |
| `GET /api/sesion` | Avance del alumno según el servidor |
| `POST /api/intentos` | Registra y califica un intento; envía la nota a Moodle |
| `/curso/…` | El curso (mismas páginas que en GitHub Pages) |

## Seguridad

- Solo se registran los Moodle listados en `MOODLE_PERMITIDOS`.
- La firma del `id_token` se verifica con las claves públicas de Moodle; se comprueban `issuer`, `client_id`,
  `deployment_id`, `nonce` y que el `state` se use una sola vez y en menos de 10 minutos.
- El `state` se guarda en la BD, no en cookies: dentro del iframe de Moodle los navegadores bloquean cookies de terceros.
- La sesión del alumno es un token firmado de 8 horas que el curso envía en cada llamada a `/api`.
- El servidor califica con su copia del banco; ignora cualquier puntaje que envíe el navegador.

## Configuración en Moodle

Paso a paso en [09 · Instalación de pruebas](09-instalacion-pruebas.md).
