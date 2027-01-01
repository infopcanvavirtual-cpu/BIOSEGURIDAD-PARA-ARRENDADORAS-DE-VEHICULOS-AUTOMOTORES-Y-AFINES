# 09 · Instalación de pruebas: Docker + Cloudflare + Moodle

Guía para conectar el curso con el **Moodle de creación** usando el backend en tu computadora.
Tiempo estimado: 30 minutos la primera vez.

```mermaid
flowchart LR
    M[Moodle de creación] -- HTTPS --> T[Túnel de Cloudflare]
    T --> B[Backend en Docker<br/>localhost:3000]
    B --> D[(MariaDB en Docker)]
```

## Requisitos

- Docker Desktop abierto.
- `cloudflared` instalado.
- Acceso de **administrador del sitio** en el Moodle de creación.
- Este repositorio descargado en tu computadora (`git clone` o GitHub Desktop).

## 1. Configurar el backend

```bash
cd backend
cp .env.example .env
```

Edita `.env`:

| Variable | Qué poner |
| --- | --- |
| `DB_CLAVE`, `DB_CLAVE_ROOT` | Dos claves cualquiera, largas |
| `SECRETO_SESION` | Resultado de `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` (o cualquier texto largo al azar) |
| `MOODLE_PERMITIDOS` | La dirección del Moodle de creación, sin barra final. Ej.: `https://creacion.infop.hn` |
| `URL_PUBLICA` | Déjala vacía por ahora |

## 2. Arrancar

```bash
docker compose up --build -d
docker compose logs -f backend
```

Debe aparecer `Curso cargado: … · 3 unidades` y `Backend INFOP escuchando en el puerto 3000`.
Comprueba http://localhost:3000/salud → `{"estado":"ok","bd":"ok"}`.

## 3. Abrir el túnel

**Opción rápida** (la dirección cambia cada vez que reinicias el túnel):

```bash
cloudflared tunnel --url http://localhost:3000
```

Copia la dirección `https://….trycloudflare.com` que aparece. Mientras el túnel siga abierto, la dirección no cambia.

**Opción fija** (recomendada si INFOP tiene un dominio en Cloudflare): un túnel con nombre y un subdominio,
por ejemplo `cursos-pruebas.infop.hn`. Así no hay que volver a registrar la herramienta en Moodle.

> Si la dirección del túnel cambia, hay que borrar la herramienta en Moodle y registrarla de nuevo (paso 4).

## 4. Registrar la herramienta en Moodle (una sola vez por dirección)

1. **Administración del sitio → Extensiones → Módulos de actividad → Herramienta externa → Gestionar herramientas.**
2. En **URL de la herramienta** pega: `https://<tu-túnel>/lti/registro` y toca **Añadir LTI Advantage**.
3. Se abre una ventana que dice **Herramienta registrada**. Ciérrala.
4. La herramienta **INFOP Virtual · Cursos** aparece como pendiente: toca **Activar**.
5. En su configuración (ícono de engranaje), revisa:
   - **Servicios → IMS LTI Assignment and Grade Services:** "Usar este servicio para la sincronización de calificaciones y la gestión de columnas".
   - **Privacidad:** compartir nombre y correo del usuario.
   - **Contenedor de lanzamiento por defecto:** Incrustar.

## 5. Agregar el curso a una promoción (curso de Moodle)

1. En el curso de Moodle, **Activar edición → Añadir una actividad → Herramienta externa**.
2. **Herramienta preconfigurada:** INFOP Virtual · Cursos. Nombre: "Curso de Bioseguridad".
3. **Calificación:** tipo Puntuación, máxima **100**, **calificación para aprobar 80**.
4. Guarda y abre la actividad con un usuario **estudiante** de prueba.

## 6. Comprobar

- El curso se abre dentro de Moodle sin pedir registro.
- Responde la evaluación de la Unidad 01: al terminar aparece "Intento registrado. Tu nota del curso en Moodle va en …".
- En Moodle, **Calificaciones** del curso: la columna "Curso de Bioseguridad" muestra la misma nota.
- En HeidiSQL (`localhost:3307`, usuario `infop`): tablas `promocion`, `participante`, `intento`, `envio_nota`.

## Si algo falla

| Mensaje | Causa probable |
| --- | --- |
| "Este Moodle no está en MOODLE_PERMITIDOS" | La dirección en `.env` no coincide exactamente con la de Moodle (revisa `https`, `www`, barra final). Reinicia con `docker compose up -d` tras cambiarla. |
| "Esta instancia de Moodle no está registrada" | Falta el paso 4, o el túnel cambió de dirección. |
| "deployment_id no coincide" | Se registró dos veces: borra la herramienta en Moodle y regístrala de nuevo. |
| "Firma de Moodle no válida" | Reloj de la computadora desfasado, o la herramienta se registró en otro Moodle. |
| "La nota se enviará en unos minutos" | Moodle no respondió; el backend reintenta cada 5 minutos. Ver `docker compose logs backend`. |
| "Esta actividad de Moodle no recibe calificaciones" | En el paso 4.5 no se activó el servicio de calificaciones, o la actividad no tiene calificación (paso 5.3). |

## Sección (grupo) del alumno — opcional

Para que los reportes separen por sección, crea en Moodle un **token de servicio web** de solo lectura
con la función `core_group_get_course_user_groups` y ponlo en `MOODLE_WS_TOKEN`. Sin token, todo funciona
pero la sección queda vacía.
