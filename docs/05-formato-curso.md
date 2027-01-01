# 05 · Formato del curso

Cada curso es un archivo de datos que la plantilla maestra lee: [`data/curso.js`](../data/curso.js),
más un banco de práctica por unidad en [`data/banco/`](../data/banco/). El diseño no cambia entre cursos.
Cada campo sale directo de la curricular (formato DC-RE-002). Paso a paso en el
[manual del virtualizador](08-manual-virtualizador.md).

Los datos van en archivos `.js` (`window.INFOP_CURSO = {…}`) y no `.json` para que el curso funcione
también al abrirlo directo desde la carpeta. Lo que va entre llaves es JSON válido.

## Qué dibuja la plantilla con estos datos

| Página | Se genera con |
| --- | --- |
| Portada (`index.html`) | Título, horas, número de unidades, reglas de evaluación, tarjetas de unidades y progreso |
| Unidad (`unidades/und-XX/index.html`) | Título, descripción, horas, objetivos de aprendizaje y recursos de la unidad |
| Evaluación (`unidades/und-XX/evaluacion.html`) | Reglas de evaluación; banco de práctica `data/banco/und-XX.js` y banco oficial privado |
| Avance y nota (`js/progress.js`) | Número de unidades, recursos y preguntas por intento |

## Correspondencia con la curricular

| Curricular | Campo |
| --- | --- |
| Código y título de la calificación | `codigo`, `titulo` |
| Objetivo, perfil de salida, requisitos de entrada | `objetivo`, `perfilSalida`, `requisitos` |
| Duración, horas teóricas y prácticas | `horas.total`, `horas.teoricas`, `horas.practicas` |
| Unidad didáctica: nombre, objetivo, tiempos | `unidades[].titulo`, `objetivo`, `horas` |
| Saber / Saber hacer / Saber ser | `unidades[].saber`, `saberHacer`, `saberSer` |
| Criterios de evaluación | `unidades[].criterios[]` |
| Glosario | `glosario[]` |
| Bibliografía | `bibliografia[]` |

## Ejemplo (Bioseguridad, recortado)

```json
{
  "codigo": "C:226303",
  "titulo": "Medidas de bioseguridad para arrendadoras de vehículos automotores y afines",
  "version": 1,
  "objetivo": "Aplicar medidas de bioseguridad y prevención para los trabajadores, clientes y proveedores que visiten las instalaciones de las arrendadoras de vehículos.",
  "perfilSalida": "Estará en capacidad de adoptar medidas de protección y seguridad establecidas para las buenas prácticas de bioseguridad en su puesto de trabajo.",
  "requisitos": "Haber aprobado el proceso de selección establecido.",
  "horas": { "total": 20, "teoricas": 7, "practicas": 13 },
  "evaluacion": { "preguntasPorIntento": 10, "aprobarUnidad": 8, "intentos": 2, "aprobarCurso": 80 },
  "unidades": [
    {
      "numero": 1,
      "titulo": "Medidas de bioseguridad y desinfección personal",
      "objetivo": "Aplicar las medidas de bioseguridad y protocolos de prevención en las instalaciones de su trabajo, contra el COVID-19.",
      "horas": { "total": 2, "teoricas": 1, "practicas": 1 },
      "saber": ["Medidas de prevención en las áreas de trabajo", "Distanciamiento personal", "Normas de etiqueta respiratoria", "Equipo de protección personal (EPP)", "Protocolo de desinfección personal"],
      "saberHacer": ["Realizar el lavado de manos y uso de gel desinfectante con la técnica adecuada"],
      "saberSer": ["Preventivo", "Responsable", "Limpio"],
      "criterios": [
        { "id": "u1-c1", "texto": "El equipo de bioseguridad personal es utilizado." },
        { "id": "u1-c2", "texto": "El lavado de manos, uso de gel desinfectante y otros es realizado utilizando la técnica adecuada." }
      ],
      "recursos": ["presentacion", "material", "juego", "evaluacion"]
    }
  ],
  "glosario": [
    { "termino": "EPP", "definicion": "Equipo de protección personal brindado para aplicar las normas de bioseguridad." }
  ],
  "bibliografia": ["Secretaría de Trabajo y Seguridad Social. Protocolo de Bioseguridad por motivo de la pandemia de COVID-19 para Arrendadoras de Vehículos Automotores y Afines. Versión 2, 2020."]
}
```

El banco de preguntas va en un archivo aparte que solo lee el servidor, nunca en la carpeta pública.

## Flujo para un curso nuevo

1. Llega la curricular en PDF.
2. Se genera el archivo de datos del curso y un primer banco de preguntas por criterio.
3. El virtualizador revisa contenido, recursos y preguntas.
4. Se publica y se agrega la actividad LTI en el curso de Moodle de la promoción.

## Observaciones de la curricular de Bioseguridad

- La Unidad 03 no tiene objetivo escrito.
- La página 9 indica 08:00 de duración del módulo; el total y la suma de unidades dan 20:00.
- La portada del curso actual dice "7 horas en total"; la curricular dice 20 horas.

## Campos de la interfaz 2027 (opcionales, en cada unidad)

| Campo | Valores | Para qué |
| --- | --- | --- |
| `ilustracion` | `manos`, `vehiculo`, `mostrador` | Dibujo de la tarjeta y la portada de la unidad |
| `edificio` | `{ "tipo": "higiene" \| "taller" \| "ventas", "nombre": "…" }` | Edificio de la unidad en el terreno de Max (solo cursos de 3 unidades) |
