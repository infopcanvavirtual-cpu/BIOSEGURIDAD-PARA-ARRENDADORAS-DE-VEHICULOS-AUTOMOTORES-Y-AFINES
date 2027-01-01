# 13 · Banco de preguntas seguro

Antes, el navegador descargaba el banco completo con las respuestas, y el banco estaba en este repositorio,
que es público. Ahora hay dos bancos:

| Banco | Dónde está | Para qué sirve |
| --- | --- | --- |
| **Práctica** | `data/banco/und-XX.js`, en este repositorio | Demostración y pruebas. Sus respuestas son públicas |
| **Oficial** | Una carpeta privada del servidor (`RUTA_BANCO`) | Evaluación con nota. **Nunca se sube a este repositorio** |

Las preguntas de práctica ya se publicaron y siguen en el historial de Git: no deben pasarse al banco oficial.

## Cómo funciona un intento

```mermaid
sequenceDiagram
    participant N as Navegador
    participant S as Servidor
    participant M as Moodle
    N->>S: POST /api/evaluaciones/01
    S->>S: Elige 10 preguntas no vistas y las guarda
    S-->>N: Enunciados y opciones, sin las respuestas
    N->>S: POST /api/intentos (posición elegida en cada pregunta)
    S->>S: Califica y cierra el intento
    S->>M: Nota del curso (LTI o plan B)
    S-->>N: Resultado y revisión
```

- **Cerrar la página no gasta otro intento**: al volver se retoma el mismo, con las mismas preguntas.
  Tampoco sirve para ver preguntas distintas.
- **El segundo intento no repite preguntas** si la unidad tiene al menos 20 activas. Se recomiendan 30:
  10 categorías con 3 preguntas cada una.
- Las respuestas correctas solo salen del servidor al aprobar o al terminar los 2 intentos.
- El avance que manda es el del servidor: la persona puede seguir en otro teléfono.
- El servidor no publica `data/banco`, ni siquiera el de práctica.

## Instalar el banco oficial

1. En el servidor, crear la carpeta `backend/banco-privado/` (ya está en `.gitignore`).
2. Copiar ahí `und-01.json`, `und-02.json` y `und-03.json`.
3. En `backend/.env`, escribir `RUTA_BANCO=/app/banco` (con Docker) o la ruta de la carpeta (sin Docker).
4. Reiniciar: `docker compose up -d --build`.
5. Comprobar en el registro del servidor la línea `Banco de preguntas: oficial (carpeta privada)`.

Si falta un archivo o tiene un error, el servidor se detiene e indica cuál: no cae en el banco de práctica.
No hay que cambiar la estructura de la base de datos.

Formato de cada archivo:

```json
{
  "unidad": "01",
  "version": 1,
  "preguntas": [
    {
      "id": "u01-b01",
      "categoria": "Tema",
      "criterio": "u01-c1",
      "contexto": "Situación: opcional.",
      "enunciado": "¿Pregunta?",
      "opciones": ["A", "B", "C", "D"],
      "correcta": 0,
      "explicacion": "Por qué."
    }
  ]
}
```

Para retirar una pregunta basta con quitarla del archivo o poner `"activa": false`. Los intentos
anteriores la conservan. Para cambiar su contenido, retirarla y agregar otra con un `id` nuevo.

## Lo que esto no evita

- Que alguien tome fotos de la pantalla o comparta las preguntas.
- Que otra persona responda con la cuenta del participante.
- Al actualizar desde la versión anterior, un cuestionario que esté a medias en un navegador debe comenzarse de nuevo.
