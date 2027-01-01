/*
 * Datos del curso. Es el ÚNICO archivo que cambia entre un curso y otro (más los bancos de preguntas).
 * El contenido entre llaves es JSON válido: el backend lo puede leer igual.
 * Formato documentado en docs/05-formato-curso.md.
 */
window.INFOP_CURSO = {
  "id": "infop-bioseguridad",
  "codigo": "C:226303",
  "version": 1,
  "titulo": "Bioseguridad para Arrendadoras de Vehículos Automotores y Afines",
  "tituloCorto": "Bioseguridad",
  "marca": "Bioseguridad 2.0",
  "lema": "Tu espacio de aprendizaje, organizado en un solo lugar.",
  "videoBienvenida": "https://www.canva.com/design/DAHcZuW6EfU/aQV8E9YZNb16u08vamsVPQ/watch?embed",
  "objetivo": "Aplicar medidas de bioseguridad y prevención para los trabajadores, clientes y proveedores que visiten las instalaciones de las arrendadoras de vehículos para la contratación de sus servicios.",
  "perfilSalida": "Estará en capacidad de adoptar medidas de protección y seguridad establecidas para las buenas prácticas de bioseguridad en su puesto de trabajo.",
  "requisitos": "Haber aprobado el proceso de selección establecido.",
  "horas": { "total": 20, "teoricas": 7, "practicas": 13 },
  "evaluacion": { "preguntasPorIntento": 10, "aprobarUnidad": 8, "intentos": 2, "aprobarCurso": 80 },
  "recursos": [
    { "tipo": "presentacion", "titulo": "Presentación", "corto": "Presentación", "archivo": "presentacion.html", "icono": "i-slides", "simbolo": "▤", "accion": "Explorar" },
    { "tipo": "material", "titulo": "Material de estudio", "corto": "Material", "archivo": "material.html", "icono": "i-book", "simbolo": "▥", "accion": "Leer" },
    { "tipo": "juego", "titulo": "Juego educativo", "corto": "Juego", "archivo": "juego.html", "icono": "i-game", "simbolo": "▷", "accion": "Practicar" },
    { "tipo": "evaluacion", "titulo": "Evaluación", "corto": "Evaluación", "archivo": "evaluacion.html", "icono": "i-check", "simbolo": "✓", "accion": "Evaluar" }
  ],
  "unidades": [
    {
      "id": "01",
      "ilustracion": "manos",
      "edificio": { "tipo": "higiene", "nombre": "Estación de higiene" },
      "titulo": "Bioseguridad y desinfección personal",
      "tituloCurricular": "Medidas de bioseguridad y desinfección personal",
      "descripcion": "Aprende a identificar riesgos y aplicar prácticas de higiene y protección personal en el trabajo de arrendadoras de vehículos.",
      "horas": { "total": 2, "teoricas": 1, "practicas": 1 },
      "objetivo": "Aplicar las medidas de bioseguridad y protocolos de prevención en las instalaciones de su trabajo, contra el COVID-19.",
      "objetivosAprendizaje": [
        "Reconocer el propósito de las medidas de bioseguridad.",
        "Aplicar hábitos de higiene de manos y etiqueta respiratoria.",
        "Seleccionar y utilizar equipo de protección personal según la tarea y el riesgo.",
        "Identificar oportunidades de mejora mediante una lista de verificación."
      ],
      "saber": ["Medidas de prevención en las áreas de trabajo", "Distanciamiento personal", "Normas de etiqueta respiratoria", "Desinfección personal", "Equipo de protección personal (EPP)", "Protocolo de desinfección personal", "Limpieza de área de trabajo", "Higiene y desinfección en el área de trabajo"],
      "saberHacer": [
        "Utilizar el equipo de bioseguridad personal para mantener la higiene y limpieza.",
        "Realizar el lavado de manos, uso de gel desinfectante y otros, utilizando la técnica adecuada.",
        "Aplicar las normas de etiqueta respiratoria al toser, estornudar y con personas sospechosas o con problemas respiratorios.",
        "Realizar el distanciamiento personal según las medidas de la Organización Mundial de la Salud.",
        "Aplicar el protocolo de limpieza y desinfección de cada una de las áreas de trabajo y áreas personales."
      ],
      "saberSer": ["Preventivo", "Responsable", "Limpio"],
      "criterios": [
        { "id": "u01-c1", "texto": "El equipo de bioseguridad personal es utilizado." },
        { "id": "u01-c2", "texto": "El lavado de manos, uso de gel desinfectante y otros es realizado, utilizando la técnica adecuada." },
        { "id": "u01-c3", "texto": "Las normas de etiqueta respiratoria son aplicadas al toser, estornudar y distanciamiento a personas sospechosas o con problemas respiratorios." },
        { "id": "u01-c4", "texto": "El distanciamiento personal es realizado considerando las medidas establecidas por la Organización Mundial de la Salud." },
        { "id": "u01-c5", "texto": "El protocolo de limpieza y desinfección es aplicado para mantener la higiene en cada una de las áreas de trabajo y áreas personales." }
      ],
      "descripcionRecursos": {
        "presentacion": "Conceptos fundamentales y medidas de prevención.",
        "material": "Lectura, ejemplos, lista de verificación y generación de PDF.",
        "juego": "Ordena las fichas para reconstruir la secuencia de higiene de manos.",
        "evaluacion": "Comprueba lo aprendido con retroalimentación."
      }
    },
    {
      "id": "02",
      "ilustracion": "vehiculo",
      "edificio": { "tipo": "taller", "nombre": "Taller de limpieza" },
      "titulo": "Medidas de bioseguridad específicas para arrendadoras de vehículos",
      "tituloCurricular": "Medidas de bioseguridad específicas para arrendadoras de vehículos",
      "descripcion": "Acompaña un vehículo desde la devolución hasta su próxima entrega y documenta cada cambio de responsable.",
      "horas": { "total": 9, "teoricas": 3, "practicas": 6 },
      "objetivo": "Aplicar las medidas específicas de prevención y bioseguridad dentro de las instalaciones de las arrendadoras de vehículos.",
      "objetivosAprendizaje": [
        "Identificar los momentos críticos durante la recepción y entrega.",
        "Organizar la limpieza del vehículo y verificar su estado antes de liberarlo.",
        "Coordinar las medidas de ingreso para personal, clientes y proveedores."
      ],
      "saber": ["Seguridad personal", "Traslado de los empleados a su puesto de trabajo", "Ingresos y salida a los centros de trabajo", "Distanciamiento personal en las unidades de transporte", "Atención en salas de arrendadoras de vehículos", "Controles administrativos de empleo", "Controles técnicos dentro de las instalaciones de trabajo", "Atención al público", "Programación de citas previas a los clientes", "Recepción de vehículos en el taller", "Entrega del vehículo al cliente"],
      "saberHacer": [
        "Utilizar el equipo de seguridad personal brindado por la empresa.",
        "Aplicar protocolo de limpieza para cada una de las unidades de transporte de las empresas que traslade personal.",
        "Realizar el distanciamiento personal en las unidades de transporte según las medidas de la Organización Mundial de la Salud.",
        "Crear controles administrativos para cada una de las áreas y puestos de trabajo.",
        "Programar citas previas a los clientes con el fin de evitar aglomeraciones de personas.",
        "Aplicar el protocolo de bioseguridad, limpieza y desinfección al recibir la entrega de un vehículo.",
        "Aplicar el protocolo de limpieza e higiene en las áreas de mayor contacto físico en las unidades recibidas.",
        "Aplicar el protocolo de higiene al entregar el vehículo y ofrecer diferentes formas de pago para evitar el contacto físico entre empleados y clientes."
      ],
      "saberSer": ["Limpio", "Proactivo", "Responsable", "Preventivo", "Colaborador"],
      "criterios": [
        { "id": "u02-c1", "texto": "El equipo de seguridad personal brindado por la empresa es utilizado." },
        { "id": "u02-c2", "texto": "El protocolo de limpieza es aplicado en cada una de las unidades de transporte que traslade personal." },
        { "id": "u02-c3", "texto": "El distanciamiento personal dentro de las unidades de transporte es realizado considerando las medidas establecidas por la Organización Mundial de la Salud." },
        { "id": "u02-c4", "texto": "Las citas previas son programadas a los clientes, con el fin de evitar aglomeraciones de personas dentro de las instalaciones." },
        { "id": "u02-c5", "texto": "Las estrategias y controles técnicos son creados para mantener la higiene y limpieza dentro de las arrendadoras." },
        { "id": "u02-c6", "texto": "El protocolo de bioseguridad para el área de atención al cliente es aplicado." },
        { "id": "u02-c7", "texto": "El protocolo de bioseguridad, limpieza y desinfección es aplicado al recibir un vehículo." },
        { "id": "u02-c8", "texto": "El protocolo de limpieza e higiene es aplicado en cada una de las áreas de mayor contacto físico de las unidades recibidas." },
        { "id": "u02-c9", "texto": "El protocolo de higiene es aplicado al entregar un vehículo y poner a la disposición diferentes formas de pago, para evitar el contacto físico entre empleados y clientes." }
      ],
      "descripcionRecursos": {
        "presentacion": "Conceptos fundamentales y medidas de prevención.",
        "material": "Lectura, ejemplos, lista de verificación y generación de PDF.",
        "juego": "Resuelve cada situación de recepción, preparación y entrega.",
        "evaluacion": "Comprueba lo aprendido con retroalimentación."
      }
    },
    {
      "id": "03",
      "ilustracion": "mostrador",
      "edificio": { "tipo": "ventas", "nombre": "Sala de ventas" },
      "titulo": "Medidas de bioseguridad para el área de ventas y áreas de uso común",
      "tituloCurricular": "Medidas de bioseguridad para el área de ventas y áreas de uso común",
      "descripcion": "Inspecciona una sucursal, registra los hallazgos y comprueba que cada acción correctiva se haya atendido.",
      "horas": { "total": 9, "teoricas": 3, "practicas": 6 },
      "objetivo": "",
      "objetivosAprendizaje": [
        "Reconocer condiciones que requieren atención en ventas y zonas compartidas.",
        "Aplicar una lista de verificación a sanitarios, cafetería y puntos de contacto.",
        "Documentar cada hallazgo, asignar su corrección y verificar el cierre."
      ],
      "saber": ["Venta de repuestos: funciones del personal de seguridad, vendedor de repuestos, área de caja", "Área de almacén: recepción y despacho de mercancía, atención en ventanilla, uso de vehículos", "Uso de las áreas de comedor, baños y otros: instalaciones para comer, uso de baños, manejo de desechos sólidos y líquidos"],
      "saberHacer": [
        "Aplicar medidas de bioseguridad al ingresar a las instalaciones.",
        "Aplicar las normas de bioseguridad en el área de almacén al recibir y entregar mercancía.",
        "Aplicar el protocolo de limpieza e higiene dentro de la cafetería y áreas de alimentación que utilicen los empleados.",
        "Aplicar el protocolo de higiene en los baños y áreas de limpieza personal.",
        "Desechar los residuos sólidos y líquidos en los basureros adecuados.",
        "Limpiar y desinfectar los basureros y áreas donde se encuentran los desechos.",
        "Utilizar y desechar correctamente los equipos de protección personal usados por los empleados."
      ],
      "saberSer": ["Limpio", "Proactivo", "Responsable"],
      "criterios": [
        { "id": "u03-c1", "texto": "Las medidas de bioseguridad para ingresar a las instalaciones son aplicadas." },
        { "id": "u03-c2", "texto": "Las normas de bioseguridad y limpieza de los vehículos son aplicadas al entregarlos o recibirlos." },
        { "id": "u03-c3", "texto": "El protocolo de limpieza e higiene es aplicado dentro de la cafetería." },
        { "id": "u03-c4", "texto": "El protocolo de higiene es aplicado en los baños y áreas de limpieza personal." },
        { "id": "u03-c5", "texto": "Los residuos sólidos y líquidos son desechados en los basureros adecuados." },
        { "id": "u03-c6", "texto": "Los basureros son limpiados y desinfectados." },
        { "id": "u03-c7", "texto": "Los equipos de protección personal son utilizados y desechados." }
      ],
      "descripcionRecursos": {
        "presentacion": "Conceptos fundamentales y medidas de prevención.",
        "material": "Lectura, ejemplos, lista de verificación y generación de PDF.",
        "juego": "Clasifica cada observación como hallazgo o condición conforme.",
        "evaluacion": "Comprueba lo aprendido con retroalimentación."
      }
    }
  ],
  "glosario": [
    { "termino": "Bioseguridad", "definicion": "Conjunto de normas y medidas para proteger la salud del personal frente a riesgos biológicos, químicos y físicos a los que está expuesto en el desempeño de sus funciones, también a los pacientes y al medio ambiente." },
    { "termino": "EPP", "definicion": "Equipo de protección personal brindado para aplicar las normas de bioseguridad." },
    { "termino": "Etiqueta respiratoria", "definicion": "Conjunto de medidas recomendadas para evitar transmisiones respiratorias de agentes biológicos." },
    { "termino": "SINAGER", "definicion": "Sistema Nacional de Gestión de Riesgos." }
  ],
  "bibliografia": [
    "Secretaría de Trabajo y Seguridad Social. Protocolo de Bioseguridad por motivo de la pandemia de COVID-19 para Arrendadoras de Vehículos Automotores y Afines. Versión 2, 24 de agosto de 2020."
  ]
};
