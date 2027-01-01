/*
 * Banco de PRÁCTICA de la Unidad 02. Este archivo es público, con sus respuestas: no usar para notas.
 * Lo usa la demostración (GitHub Pages) y el servidor cuando no tiene banco oficial.
 * El banco oficial va en una carpeta privada del servidor: ver docs/13-banco-seguro.md.
 * "criterio" enlaza cada pregunta con un criterio de evaluación de data/curso.js (null = sin asignar).
 */
window.INFOP_BANCOS = window.INFOP_BANCOS || {};
window.INFOP_BANCOS["02"] = {
  "unidad": "02",
  "version": 2,
  "preguntas": [
    {
      "id": "u02-p01",
      "categoria": "Recepción",
      "criterio": "u02-c7",
      "enunciado": "Acaba de llegar un vehículo devuelto. ¿Qué estado corresponde registrar?",
      "opciones": [
        "Pendiente de preparación",
        "Disponible para entrega",
        "Fuera de inventario"
      ],
      "correcta": 0,
      "explicacion": "La devolución inicia la preparación del vehículo."
    },
    {
      "id": "u02-p02",
      "categoria": "Ingreso",
      "criterio": "u02-c5",
      "enunciado": "Un proveedor llega mientras atiendes una devolución. ¿Qué haces?",
      "opciones": [
        "Entregarle la llave",
        "Dirigirlo al punto de recepción asignado",
        "Dejar sus cajas junto al vehículo listo"
      ],
      "correcta": 1,
      "explicacion": "Los circuitos asignados permiten coordinar ambas tareas."
    },
    {
      "id": "u02-p03",
      "categoria": "Superficies",
      "criterio": "u02-c8",
      "enunciado": "¿Qué conjunto contiene puntos de contacto durante la conducción?",
      "opciones": [
        "Techo exterior y matrícula",
        "Suelo del estacionamiento",
        "Volante, controles y manijas"
      ],
      "correcta": 2,
      "explicacion": "Estos elementos se manipulan durante el uso del vehículo."
    },
    {
      "id": "u02-p04",
      "categoria": "Asignación",
      "criterio": "u02-c5",
      "enunciado": "¿Qué dato permite saber quién debe preparar el vehículo?",
      "opciones": [
        "Responsable asignado en la orden",
        "Color del uniforme del cliente",
        "Precio del alquiler"
      ],
      "correcta": 0,
      "explicacion": "La asignación hace posible seguir la tarea."
    },
    {
      "id": "u02-p05",
      "categoria": "Verificación",
      "criterio": "u02-c8",
      "enunciado": "Una manija figura pendiente en la orden. ¿Qué procede?",
      "opciones": [
        "Cerrar la orden",
        "Completar la tarea y verificarla",
        "Registrar el siguiente alquiler"
      ],
      "correcta": 1,
      "explicacion": "La preparación requiere resolver los puntos pendientes."
    },
    {
      "id": "u02-p06",
      "categoria": "Productos",
      "criterio": "u02-c8",
      "enunciado": "¿Dónde compruebas cómo usar un producto en el interior del vehículo?",
      "opciones": [
        "En su color",
        "En el tiempo disponible",
        "En las instrucciones del producto y del vehículo"
      ],
      "correcta": 2,
      "explicacion": "La tarea debe respetar las instrucciones aplicables."
    },
    {
      "id": "u02-p07",
      "categoria": "Identificación",
      "criterio": "u02-c9",
      "enunciado": "La orden y la llave corresponden a vehículos diferentes. ¿Qué haces?",
      "opciones": [
        "Resolver la discrepancia antes de entregar",
        "Cambiar la orden por cualquier otra",
        "Entregar la llave disponible"
      ],
      "correcta": 0,
      "explicacion": "La verificación debe corresponder a la unidad entregada."
    },
    {
      "id": "u02-p08",
      "categoria": "Relevo",
      "criterio": "u02-c5",
      "enunciado": "¿Qué registro ayuda más al turno siguiente?",
      "opciones": [
        "La hora de salida del cliente anterior",
        "Vehículo, estado, pendientes y responsable",
        "El número de personas en la fila"
      ],
      "correcta": 1,
      "explicacion": "El relevo requiere identificar lo realizado y lo pendiente."
    },
    {
      "id": "u02-p09",
      "categoria": "Liberación",
      "criterio": "u02-c9",
      "enunciado": "¿Cuándo se cambia el estado a disponible?",
      "opciones": [
        "Al recibir las llaves",
        "Cuando el cliente lo solicita",
        "Tras comprobar la preparación y resolver faltantes"
      ],
      "correcta": 2,
      "explicacion": "El cambio de estado depende de la verificación."
    },
    {
      "id": "u02-p10",
      "categoria": "Flujo",
      "criterio": "u02-c5",
      "enunciado": "¿Qué medida evita confundir las llaves recibidas con las listas para entrega?",
      "opciones": [
        "Separar e identificar sus puntos de custodia",
        "Juntarlas por tamaño",
        "Dejarlas dentro de cada vehículo"
      ],
      "correcta": 0,
      "explicacion": "La identificación conserva el estado operativo."
    }
  ]
};
