# 03 · Modelo de datos

BD propia en MariaDB. Separa tres cosas: el **contenido** (cursos, unidades, banco),
la **organización** que viene de Moodle (promociones, secciones, participantes) y la **actividad**
(intentos, eventos, envíos de nota). El script está en [`backend/db/esquema.sql`](../backend/db/esquema.sql).

```mermaid
erDiagram
    CURSO ||--o{ UNIDAD : tiene
    UNIDAD ||--o{ CRITERIO : evalua
    UNIDAD ||--o{ PREGUNTA : banco
    CRITERIO ||--o{ PREGUNTA : mide

    PLATAFORMA ||--o{ PROMOCION : aloja
    CURSO ||--o{ PROMOCION : se_imparte_en
    PROMOCION ||--o{ SECCION : agrupa
    PLATAFORMA ||--o{ PARTICIPANTE : identifica
    PARTICIPANTE ||--o{ MATRICULA : tiene
    PROMOCION ||--o{ MATRICULA : incluye
    SECCION ||--o{ MATRICULA : asigna

    MATRICULA ||--o{ INTENTO : realiza
    UNIDAD ||--o{ INTENTO : de
    INTENTO ||--|{ RESPUESTA : contiene
    PREGUNTA ||--o{ RESPUESTA : responde
    MATRICULA ||--o{ EVENTO : genera
    MATRICULA ||--o{ ENVIO_NOTA : recibe

    CURSO {
        int id PK
        string codigo
        string titulo
        int version
    }
    UNIDAD {
        int id PK
        int curso_id FK
        int numero
        string titulo
        decimal horas
    }
    CRITERIO {
        int id PK
        int unidad_id FK
        string descripcion
    }
    PREGUNTA {
        int id PK
        int unidad_id FK
        int criterio_id FK
        string categoria
        text enunciado
        json opciones
        int correcta
        text explicacion
        bool activa
    }
    PLATAFORMA {
        int id PK
        string nombre
        string issuer
        string client_id
        string deployment_id
    }
    PROMOCION {
        int id PK
        int plataforma_id FK
        int curso_id FK
        string moodle_course_id
        string nombre
        string lineitem_url
    }
    SECCION {
        int id PK
        int promocion_id FK
        string moodle_group_id
        string nombre
    }
    PARTICIPANTE {
        int id PK
        int plataforma_id FK
        string moodle_user_id
        string nombre
        string correo
    }
    MATRICULA {
        int id PK
        int participante_id FK
        int promocion_id FK
        int seccion_id FK
        string rol
    }
    INTENTO {
        uuid id PK
        int matricula_id FK
        int unidad_id FK
        int numero
        datetime iniciado
        datetime finalizado
        int aciertos
    }
    RESPUESTA {
        uuid intento_id FK
        int pregunta_id FK
        int orden
        int eleccion
        bool es_correcta
    }
    EVENTO {
        bigint id PK
        int matricula_id FK
        int unidad_id FK
        string tipo
        json datos
        datetime ocurrido
    }
    ENVIO_NOTA {
        bigint id PK
        int matricula_id FK
        uuid intento_id FK
        decimal nota
        string estado
        int reintentos
        datetime enviado
    }
```

## Correspondencia con Moodle

| BD propia | Moodle |
| --- | --- |
| `plataforma` | Una instancia de Moodle (creación o despliegue) |
| `promocion` | Un curso de Moodle |
| `seccion` | Un grupo dentro de ese curso |
| `participante` | Un usuario (`sub` del lanzamiento LTI) |
| `matricula.rol` | Rol LTI: alumno o docente |

## Reglas que cuida la BD

- `intento.numero` solo puede ser 1 o 2, único por matrícula y unidad.
- `respuesta` guarda qué pregunta salió en qué orden, para auditar cada intento.
- `pregunta.correcta` nunca sale del servidor.
- Una pregunta no se borra si ya fue usada: se marca `activa = 0`.
