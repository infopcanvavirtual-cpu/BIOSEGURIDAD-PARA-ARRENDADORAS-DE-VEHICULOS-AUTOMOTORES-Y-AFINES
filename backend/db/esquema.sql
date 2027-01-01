-- Esquema inicial de la BD propia (fase 0). Ver docs/03-modelo-datos.md.
-- MariaDB 10.11+, utf8mb4.

SET NAMES utf8mb4;

-- Contenido -------------------------------------------------------------

CREATE TABLE IF NOT EXISTS curso (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  codigo        VARCHAR(32)  NOT NULL,
  titulo        VARCHAR(255) NOT NULL,
  version       INT UNSIGNED NOT NULL DEFAULT 1,
  creado        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_curso_codigo_version (codigo, version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS unidad (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  curso_id      INT UNSIGNED NOT NULL,
  numero        TINYINT UNSIGNED NOT NULL,
  titulo        VARCHAR(255) NOT NULL,
  horas         DECIMAL(5,2) NOT NULL DEFAULT 0,
  UNIQUE KEY uq_unidad (curso_id, numero),
  CONSTRAINT fk_unidad_curso FOREIGN KEY (curso_id) REFERENCES curso(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS criterio (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  unidad_id     INT UNSIGNED NOT NULL,
  clave         VARCHAR(32)  NOT NULL,
  descripcion   TEXT         NOT NULL,
  UNIQUE KEY uq_criterio (unidad_id, clave),
  CONSTRAINT fk_criterio_unidad FOREIGN KEY (unidad_id) REFERENCES unidad(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pregunta (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  unidad_id     INT UNSIGNED NOT NULL,
  criterio_id   INT UNSIGNED NULL,
  clave         VARCHAR(32)  NOT NULL,          -- id del banco, p. ej. u01-p03
  categoria     VARCHAR(100) NOT NULL,
  enunciado     TEXT         NOT NULL,
  contexto      TEXT         NULL,
  opciones      JSON         NOT NULL,
  correcta      TINYINT UNSIGNED NOT NULL,      -- índice desde cero; nunca se envía al navegador
  explicacion   TEXT         NULL,
  activa        BOOLEAN      NOT NULL DEFAULT TRUE,
  creado        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pregunta_clave (unidad_id, clave),
  KEY ix_pregunta_unidad (unidad_id, activa, categoria),
  CONSTRAINT fk_pregunta_unidad FOREIGN KEY (unidad_id) REFERENCES unidad(id),
  CONSTRAINT fk_pregunta_criterio FOREIGN KEY (criterio_id) REFERENCES criterio(id),
  CONSTRAINT ck_pregunta_opciones CHECK (JSON_VALID(opciones))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Organización que viene de Moodle --------------------------------------

CREATE TABLE IF NOT EXISTS plataforma (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(100) NOT NULL,          -- p. ej. "Moodle creación", "Moodle despliegue"
  issuer        VARCHAR(255) NOT NULL,
  client_id     VARCHAR(255) NOT NULL,
  deployment_id VARCHAR(255) NOT NULL,
  auth_login_url VARCHAR(500) NOT NULL,         -- authorization_endpoint (OIDC)
  auth_token_url VARCHAR(500) NOT NULL,         -- token_endpoint (servicios: AGS)
  jwks_url      VARCHAR(500) NOT NULL,          -- claves públicas de Moodle
  activa        BOOLEAN      NOT NULL DEFAULT TRUE,
  creado        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_plataforma (issuer, client_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS promocion (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  plataforma_id    INT UNSIGNED NOT NULL,
  curso_id         INT UNSIGNED NOT NULL,
  moodle_course_id VARCHAR(64)  NOT NULL,       -- context.id del lanzamiento LTI
  nombre           VARCHAR(255) NOT NULL,
  lineitem_url     VARCHAR(500) NULL,           -- endpoint AGS donde se envía la nota
  UNIQUE KEY uq_promocion (plataforma_id, moodle_course_id),
  CONSTRAINT fk_promocion_plataforma FOREIGN KEY (plataforma_id) REFERENCES plataforma(id),
  CONSTRAINT fk_promocion_curso FOREIGN KEY (curso_id) REFERENCES curso(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS seccion (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  promocion_id    INT UNSIGNED NOT NULL,
  moodle_group_id VARCHAR(64)  NOT NULL,
  nombre          VARCHAR(255) NOT NULL,
  UNIQUE KEY uq_seccion (promocion_id, moodle_group_id),
  CONSTRAINT fk_seccion_promocion FOREIGN KEY (promocion_id) REFERENCES promocion(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS participante (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  plataforma_id  INT UNSIGNED NOT NULL,
  moodle_user_id VARCHAR(255) NOT NULL,         -- "sub" del lanzamiento LTI
  nombre         VARCHAR(255) NULL,
  correo         VARCHAR(255) NULL,
  UNIQUE KEY uq_participante (plataforma_id, moodle_user_id),
  CONSTRAINT fk_participante_plataforma FOREIGN KEY (plataforma_id) REFERENCES plataforma(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS matricula (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  participante_id INT UNSIGNED NOT NULL,
  promocion_id    INT UNSIGNED NOT NULL,
  seccion_id      INT UNSIGNED NULL,
  rol             ENUM('alumno','docente') NOT NULL DEFAULT 'alumno',
  primer_acceso   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ultimo_acceso   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_matricula (participante_id, promocion_id),
  KEY ix_matricula_seccion (seccion_id),
  CONSTRAINT fk_matricula_participante FOREIGN KEY (participante_id) REFERENCES participante(id),
  CONSTRAINT fk_matricula_promocion FOREIGN KEY (promocion_id) REFERENCES promocion(id),
  CONSTRAINT fk_matricula_seccion FOREIGN KEY (seccion_id) REFERENCES seccion(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Actividad -------------------------------------------------------------

CREATE TABLE IF NOT EXISTS intento (
  id            VARCHAR(64)  NOT NULL PRIMARY KEY,   -- attemptId, clave de idempotencia
  matricula_id  INT UNSIGNED NOT NULL,
  unidad_id     INT UNSIGNED NOT NULL,
  banco_version INT UNSIGNED NOT NULL DEFAULT 1,
  numero        TINYINT UNSIGNED NOT NULL,
  iniciado      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finalizado    DATETIME     NULL,
  aciertos      TINYINT UNSIGNED NULL,
  UNIQUE KEY uq_intento_numero (matricula_id, unidad_id, numero),
  CONSTRAINT fk_intento_matricula FOREIGN KEY (matricula_id) REFERENCES matricula(id),
  CONSTRAINT fk_intento_unidad FOREIGN KEY (unidad_id) REFERENCES unidad(id),
  CONSTRAINT ck_intento_numero CHECK (numero BETWEEN 1 AND 2),
  CONSTRAINT ck_intento_aciertos CHECK (aciertos IS NULL OR aciertos <= 10)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS respuesta (
  intento_id    VARCHAR(64)  NOT NULL,
  pregunta_id   INT UNSIGNED NOT NULL,
  orden         TINYINT UNSIGNED NOT NULL,       -- posición en que se mostró
  eleccion      TINYINT UNSIGNED NULL,           -- índice original elegido
  es_correcta   BOOLEAN      NULL,
  PRIMARY KEY (intento_id, orden),
  UNIQUE KEY uq_respuesta_pregunta (intento_id, pregunta_id),
  CONSTRAINT fk_respuesta_intento FOREIGN KEY (intento_id) REFERENCES intento(id),
  CONSTRAINT fk_respuesta_pregunta FOREIGN KEY (pregunta_id) REFERENCES pregunta(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS evento (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  matricula_id  INT UNSIGNED NOT NULL,
  unidad_id     INT UNSIGNED NULL,
  tipo          VARCHAR(50)  NOT NULL,           -- p. ej. recurso_abierto, actividad_completada
  datos         JSON         NULL,
  ocurrido      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_evento_matricula (matricula_id, ocurrido),
  KEY ix_evento_tipo (tipo, ocurrido),
  CONSTRAINT fk_evento_matricula FOREIGN KEY (matricula_id) REFERENCES matricula(id),
  CONSTRAINT fk_evento_unidad FOREIGN KEY (unidad_id) REFERENCES unidad(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS envio_nota (
  id            BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  matricula_id  INT UNSIGNED NOT NULL,
  intento_id    VARCHAR(64)  NOT NULL,
  nota          DECIMAL(5,2) NOT NULL,           -- 0 a 100
  estado        ENUM('pendiente','enviado','error') NOT NULL DEFAULT 'pendiente',
  reintentos    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  respuesta_moodle TEXT      NULL,
  creado        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  enviado       DATETIME     NULL,
  UNIQUE KEY uq_envio_intento (intento_id),
  KEY ix_envio_estado (estado),
  CONSTRAINT fk_envio_matricula FOREIGN KEY (matricula_id) REFERENCES matricula(id),
  CONSTRAINT fk_envio_intento FOREIGN KEY (intento_id) REFERENCES intento(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- LTI ------------------------------------------------------------------

-- Estado del inicio de sesión OIDC. Se guarda en la BD y no en cookies porque el curso
-- se abre dentro de un iframe de Moodle, donde los navegadores bloquean cookies de terceros.
CREATE TABLE IF NOT EXISTS lti_estado (
  state         VARCHAR(64)  NOT NULL PRIMARY KEY,
  nonce         VARCHAR(64)  NOT NULL,
  plataforma_id INT UNSIGNED NOT NULL,
  creado        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_lti_estado_creado (creado),
  CONSTRAINT fk_lti_estado_plataforma FOREIGN KEY (plataforma_id) REFERENCES plataforma(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Par de claves RSA de la herramienta: la pública se publica en /lti/jwks.
CREATE TABLE IF NOT EXISTS herramienta_clave (
  kid           VARCHAR(64)  NOT NULL PRIMARY KEY,
  privada       JSON         NOT NULL,
  publica       JSON         NOT NULL,
  creado        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
