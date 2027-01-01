# 12 · Plan B: enviar la nota por servicio web

Alternativa para demostrar el curso en `plataformavirtual.infop.hn` mientras el servidor bloquea la cabecera `Authorization`.
Solo cambia cómo se entrega la nota; el alumno no nota diferencia.

```mermaid
flowchart LR
    A[Alumno abre la actividad en Moodle] -- LTI: identidad firmada --> B[Backend]
    B -- califica --> B
    B -- core_grades_update_grades<br/>token en el cuerpo --> C[Calificaciones de Moodle]
```

| | LTI completo | Plan B |
| --- | --- | --- |
| Identidad del alumno | LTI | LTI |
| Registro de la herramienta | Automático | Manual |
| Entrega de la nota | AGS (cabecera `Authorization`) | Servicio web (sin esa cabecera) |
| Permiso | Temporal, se renueva solo | Token fijo que hay que proteger |
| Por cada promoción nueva | Nada extra | Dar permiso al usuario técnico y agregar `curso:actividad` |

> **Antes de empezar:** pide la autorización del responsable de la plataforma. El token permite escribir notas en el Moodle oficial. Crea un servicio nuevo; no modifiques los que ya existen, porque otros sistemas pueden usarlos.

Los pasos 2, 3 y 4 necesitan permisos de administrador del sitio.

## 1. Arrancar el backend con una dirección HTTPS

Sigue los pasos 1 a 3 del [documento 09](09-instalacion-pruebas.md). En `.env`:

```
MOODLE_PERMITIDOS=https://plataformavirtual.infop.hn
```

En lo que sigue, `https://TUNEL` es la dirección pública del backend.

## 2. Registrar la herramienta a mano

**Administración del sitio → Extensiones → Herramienta externa → Gestionar herramientas → configurar una herramienta manualmente.**

| Campo | Valor |
| --- | --- |
| Nombre | INFOP Virtual · Cursos |
| URL de la herramienta | `https://TUNEL/lti/launch` |
| Versión de LTI | LTI 1.3 |
| Tipo de clave pública | URL del conjunto de claves (Keyset URL) |
| Conjunto de claves públicas | `https://TUNEL/lti/jwks` |
| URL de inicio de sesión | `https://TUNEL/lti/login` |
| URI de redirección | `https://TUNEL/lti/launch` |
| Contenedor de lanzamiento | Incrustar, sin bloques |
| Privacidad → compartir nombre y correo | Siempre |
| Privacidad → aceptar calificaciones | Siempre |

Guarda y toca la lupa de la herramienta. Copia el **ID de cliente** (Client ID) y el **ID de despliegue** (Deployment ID), y regístralos en el backend:

```bash
docker compose exec backend node src/registrar.js https://plataformavirtual.infop.hn ID_CLIENTE ID_DESPLIEGUE
```

Debe responder `Moodle registrado: https://plataformavirtual.infop.hn`.

## 3. Agregar la actividad

En el curso 3067: **Añadir una actividad → Herramienta externa**, con la herramienta anterior, calificación máxima **100** y para aprobar **80**.
Ábrela y copia el número de la dirección: `mod/lti/view.php?id=NÚMERO`.

## 4. Crear el usuario técnico y su token

1. Usuario nuevo, por ejemplo `infop_notas`.
2. **Rol de sistema** con un solo permiso: `webservice/rest:use`. Asígnalo al usuario.
3. **Rol de curso** con un solo permiso: `moodle/grade:edit`. Matricula al usuario con ese rol **solo en el curso 3067**.
4. Comprueba que los servicios web y el protocolo REST estén habilitados.
5. **Servicios externos → Agregar:** servicio «INFOP Notas», habilitado, *solo usuarios autorizados*. Agrega únicamente la función `core_grades_update_grades` y autoriza a `infop_notas`.
6. **Gestionar tokens → Crear token** para ese usuario y ese servicio. Ponle fecha de vencimiento cercana a la demostración.

## 5. Activar el plan B

En `backend/.env` (nunca en GitHub ni por chat):

```
MOODLE_NOTAS_TOKEN=el-token
MOODLE_NOTAS_ACTIVIDADES=3067:NÚMERO
```

```bash
docker compose up --build -d
```

Entra con un **estudiante de prueba**, responde la Unidad 01 y revisa Calificaciones.

## Si algo falla

La respuesta de Moodle queda en la tabla `envio_nota` y en `docker compose logs backend`. Los envíos fallidos se reintentan cada 5 minutos, hasta 10 veces.

| Mensaje | Causa |
| --- | --- |
| `invalidtoken` | Token mal copiado o vencido |
| `accessexception` | La función no está en el servicio, el usuario no está autorizado o le falta `webservice/rest:use` |
| `errorcoursecontextnotvalid` | El usuario técnico no está matriculado en ese curso |
| `nopermissiontoviewgrades` | Le falta `moodle/grade:edit` en el curso |
| `invalidcoursemodule` | El número de la actividad no es el de `view.php?id=` |
| "no recibe calificaciones" en la evaluación | El curso no está en `MOODLE_NOTAS_ACTIVIDADES` |

## Al terminar o al volver a LTI completo

Borra el token en Moodle y vacía `MOODLE_NOTAS_TOKEN`. Con la cabecera corregida, activa en la herramienta el servicio de calificaciones (AGS). No hay que cambiar el curso.

## Prueba realizada (1 de enero de 2027)

Moodle 4.5.8 local, detrás de un proxy que quita la cabecera `Authorization`; herramienta registrada a mano y sin servicio AGS; usuario técnico con los permisos de arriba.

| Intento | Aciertos | Nota en Moodle |
| --- | --- | --- |
| Unidad 01, intento 1 | 7 de 10 | 23.33 |
| Unidad 01, intento 2 | 10 de 10 | 33.33 |
| Unidad 02, intento 1 | 9 de 10 | 63.33 |
| Unidad 03, intento 1 | 8 de 10 | 90.00 (aprobado) |

Con el mismo token, Moodle rechazó calificar en otro curso y consultar usuarios. No se ha probado en el servidor de INFOP.
