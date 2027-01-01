# Guía con Max y capa visual 2027

## Archivos

| Archivo | Qué hace |
| --- | --- |
| `css/max.css` | Portada, mapa de ruta, tarjetas, franja de Max y guía. Se carga **siempre al final**. |
| `js/iconos.js` | Todos los iconos (`i-…`) e ilustraciones de unidad (`il-…`) en un solo sprite. |
| `js/max.js` | Mensajes de Max en cada página, reacciones en juegos y evaluación, avisos de logro. |
| `js/ruta.js` | Mapa de ruta, botón «Continuar» e insignias de la página principal. |
| `js/terreno.js` | «La arrendadora de Max»: terreno que se construye con el avance. |
| `js/guia-max.js` | Juego de 5 retos (cada uno construye una parte de la caseta de Max) y ayudas «¿Cómo funciona esta página?». |
| `assets/max/*.webp` | 16 poses de la mascota, optimizadas. |
| `assets/fonts/lexend.woff2` | Tipografía Lexend (licencia OFL en `assets/licenses`). |

## Usarla en otro curso

- Los textos toman unidades, recursos, aciertos e intentos de `data/curso.js`; no hay que editar la guía.
- Cada unidad puede indicar `"ilustracion"`: `manos`, `vehiculo` o `mostrador`. Para una nueva, agrega un símbolo `il-nombre` en `js/iconos.js`.

- El terreno se usa cuando las 3 unidades tienen `"edificio": { "tipo", "nombre" }`. Tipos disponibles: `higiene`, `taller`, `ventas`. Si falta alguno, o el curso tiene otra cantidad de unidades, el inicio muestra la carretera, que admite cualquier número.

## Comportamiento

- Cada actividad completada agrega una de las 4 partes del edificio. Las piezas nuevas caen al volver al inicio; lo ya visto se guarda con el sufijo `terreno`.

- Se ofrece sola en la primera visita, si el participante aún no tiene avance. Después se abre desde «Guía con Max».
- No suma avance ni nota. Guarda su estado en `localStorage` con el mismo prefijo del curso, sufijo `guia-max` (`vista` o `hecha`).
- Para volver a verla como alumno nuevo, abre el curso en una ventana de incógnito.
- `js/progress.js` ahora emite `infop:actividad` (actividad recién completada) e `infop:progreso`. Las reglas de aprobación no cambiaron.

## Navegadores compatibles

| Navegador | Desde |
| --- | --- |
| Safari en iPhone y iPad | iOS 14.5 |
| Chrome, Edge, Opera, Brave y Samsung Internet | Versiones de 2021 en adelante |
| Firefox | Versiones de 2021 en adelante |

- `js/compat.js` completa funciones que faltan en navegadores de hace unos años y avisa si son demasiado antiguos. Debe ser el primer script de cada página.
- Probado en los motores Chromium y WebKit (el de Safari), dentro de un visor como el de Moodle. Faltan Firefox y teléfonos físicos.
- No usar expresiones regulares con `(?<=` o `(?<!`: impiden abrir el archivo completo en iOS 16.3 o anterior.
- En las diapositivas, los tamaños se escriben `calc(N*var(--cq))` en lugar de `Ncqw`.
- **Simulador de Chrome:** dentro de Moodle muestra el curso reducido si la densidad (DPR) no es 1. Usa DPR 1 o un teléfono real.
- Opera Mini en modo de ahorro extremo no ejecuta bien páginas interactivas y no es compatible.
