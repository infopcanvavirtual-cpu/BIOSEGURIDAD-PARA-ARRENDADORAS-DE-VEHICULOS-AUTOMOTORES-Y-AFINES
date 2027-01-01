# 08 · Manual del virtualizador: crear un curso nuevo

Con la plantilla maestra, un curso nuevo se arma copiando el repositorio de Bioseguridad y cambiando
**solo los datos**. El diseño, la navegación, el avance y la evaluación no se tocan.

## Qué archivos cambian

| Archivo | Qué contiene | ¿Se cambia? |
| --- | --- | --- |
| `data/curso.js` | Título, horas, unidades, objetivos, criterios, glosario, reglas de evaluación | **Sí** |
| `data/banco/und-XX.js` | Preguntas **de práctica** (públicas) de cada unidad | **Sí**, uno por unidad |
| `backend/banco-privado/und-XX.json` | Preguntas **oficiales**. No se suben al repositorio: ver [13 · Banco seguro](13-banco-seguro.md) | **Sí**, uno por unidad |
| `unidades/und-XX/presentacion.html`, `material.html`, `juego.html` | Recursos de cada unidad | **Sí** (contenido propio de cada tema) |
| `unidades/und-XX/index.html`, `evaluacion.html` | Páginas que se dibujan solas desde los datos | No: se copian tal cual |
| `index.html`, `css/`, `js/` | Plantilla maestra | No |

## Pasos

1. **Copiar el repositorio.** En GitHub, crear un repositorio nuevo para el curso y copiar el de Bioseguridad.
2. **Llenar `data/curso.js` desde la curricular** (formato DC-RE-002). La correspondencia campo por campo
   está en [05 · Formato del curso](05-formato-curso.md).
   - `id`: identificador corto sin espacios, por ejemplo `infop-formacion-vial`.
   - `unidades[].id`: `"01"`, `"02"`, … en el mismo orden que la curricular.
   - `objetivosAprendizaje`: frases cortas para el alumno (3 o 4 por unidad).
   - `criterios`: copiar los criterios de evaluación de la curricular, cada uno con su `id` (`u01-c1`, …).
3. **Crear una carpeta por unidad**: `unidades/und-01/`, `unidades/und-02/`, … Copiar en cada una
   `index.html` y `evaluacion.html` de cualquier unidad de Bioseguridad, sin cambios.
4. **Crear los bancos de cada unidad**: el de práctica en `data/banco/und-01.js`, … y el oficial, con preguntas
   distintas, en la carpeta privada del servidor. Cada pregunta lleva:
   - `id` único (`u01-p01`), `categoria`, `criterio` (id del criterio que mide), `enunciado`,
     `opciones` (3 o 4), `correcta` (posición desde 0) y `explicacion`.
   - Al menos 10 preguntas activas; lo recomendado son 30 (3 por categoría) para que los intentos varíen.
5. **Agregar los recursos** de cada unidad (presentación, material, juego) en su carpeta.
6. **Probar**: abrir `index.html` con Live Server y recorrer una unidad completa, incluida la evaluación.
7. **Publicar** en GitHub Pages e incrustar en Moodle como hasta ahora.

## Comprobaciones rápidas

- Si una unidad aparece como "Unidad no encontrada", su carpeta `und-XX` no coincide con un `id` de `data/curso.js`.
- Si la evaluación dice que el banco necesita más preguntas, faltan preguntas activas en `data/banco/und-XX.js`.
- Una coma de más o de menos en los datos rompe la página: el navegador lo indica en la consola (F12).

## Cambiar una pregunta ya usada

No editar la pregunta en su lugar. Marcarla con `"activa": false`, agregar la nueva con otro `id`
y subir `version` del banco. Así los intentos anteriores siguen apuntando a la pregunta que vieron.
