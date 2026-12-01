"use strict";
/*
 * Motor del cuestionario (plantilla maestra). Lee la unidad de la carpeta (und-XX), carga su banco
 * de data/banco/und-XX.js, sortea las preguntas y guarda el intento con INFOPProgress.
 *
 * Sorteo: una pregunta por categoría hasta completar el número de preguntas; si faltan categorías,
 * completa al azar con el resto. Preguntas y opciones se barajan en cada intento.
 * Las respuestas correctas solo se muestran al aprobar o al agotar los intentos.
 *
 * Versión estática: el banco es visible en el navegador. En la fase 3 el sorteo y la calificación
 * pasan al servidor y este archivo solo mostrará lo que el servidor envíe.
 */
(() => {
  const curso = window.INFOP_CURSO;
  const progreso = window.INFOPProgress;
  const unidadId = location.pathname.match(/\/und-(\d{2})\//)?.[1];
  const unidad = curso?.unidades.find(u => u.id === unidadId);
  const reglas = curso?.evaluacion ?? { preguntasPorIntento: 10, aprobarUnidad: 8, intentos: 2 };
  const N = reglas.preguntasPorIntento;
  const $ = id => document.getElementById(id);

  let banco, preguntas = [], respuestas = [], actual = 0, attemptId;

  // ---------- Textos de la página ----------
  function textos() {
    const pct = Math.round(reglas.aprobarUnidad * 100 / N);
    document.title = `Evaluación · Unidad ${unidadId} | INFOP Virtual`;
    $("volver").textContent = `← Volver a la Unidad ${unidadId}`;
    $("marca").textContent = `✦ INFOP VIRTUAL · ${curso.tituloCorto.toUpperCase()}`;
    $("etiqueta").textContent = `Unidad ${unidadId} · Cuestionario`;
    $("titulo-unidad").textContent = unidad.titulo;
    $("regla").textContent = `Nota mínima de aprobación: ${pct}% (${reglas.aprobarUnidad} de ${N} aciertos). Tienes ${reglas.intentos} intentos y se conserva el mejor resultado.`;
    $("descripcion").textContent = `Esta evaluación tiene ${N} preguntas de selección única. Cada respuesta correcta vale ${fmt(100 / N)} puntos, para un total de 100 puntos. Puedes regresar a preguntas anteriores antes de finalizar.`;
    $("nota-aporte").textContent = `Este cuestionario aporta 1/${curso.unidades.length} de la nota del curso. Cuenta tu mejor intento. El resultado queda guardado en este navegador mientras se prepara la integración con Moodle.`;
    $("progress").setAttribute("aria-valuemax", String(N));
    $("total").textContent = N;
    $("pie").textContent = `INFOP Virtual · Unidad ${unidadId} · Evaluación de la unidad`;
  }

  const fmt = n => new Intl.NumberFormat("es-HN", { maximumFractionDigits: 2 }).format(n);

  // ---------- Sorteo ----------
  function barajar(lista) {
    const a = [...lista];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(aleatorio() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function aleatorio() {
    const b = new Uint32Array(1);
    crypto.getRandomValues(b);
    return b[0] / 2 ** 32;
  }
  function sortear() {
    const activas = banco.preguntas.filter(p => p.activa !== false);
    const porCategoria = new Map();
    for (const p of barajar(activas)) {
      if (!porCategoria.has(p.categoria)) porCategoria.set(p.categoria, []);
      porCategoria.get(p.categoria).push(p);
    }
    const elegidas = [];
    for (const grupo of barajar([...porCategoria.values()])) {
      if (elegidas.length === N) break;
      elegidas.push(grupo[0]);
    }
    const resto = barajar(activas.filter(p => !elegidas.includes(p)));
    while (elegidas.length < N && resto.length) elegidas.push(resto.pop());
    return barajar(elegidas).map(p => ({ ...p, orden: barajar(p.opciones.map((_, i) => i)) }));
  }

  // ---------- Interfaz ----------
  function mostrar(seccion) {
    for (const id of ["intro", "quiz", "result"]) $(id).classList.toggle("hidden", id !== seccion);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function intentosRestantes() {
    const quedan = progreso.attemptsLeft(unidadId);
    $("attempts-info").textContent = quedan > 0
      ? `Intentos disponibles: ${quedan} de ${reglas.intentos}.`
      : `Ya usaste tus ${reglas.intentos} intentos. Se conserva tu mejor resultado.`;
    $("start").disabled = quedan <= 0 || !banco;
    $("retry").disabled = quedan <= 0;
    $("retry").classList.toggle("hidden", quedan <= 0);
    return quedan;
  }

  function dibujar() {
    const p = preguntas[actual];
    const respondidas = respuestas.filter(v => v !== null).length;
    $("number").textContent = `${actual + 1} / ${N}`;
    $("answered").textContent = respondidas;
    $("progress").setAttribute("aria-valuenow", respondidas);
    $("fill").style.width = (respondidas / N * 100) + "%";
    $("category").textContent = p.categoria;
    $("question").textContent = p.enunciado;
    $("context").classList.toggle("hidden", !p.contexto);
    $("context").textContent = p.contexto || "";
    $("choices").replaceChildren(...p.orden.map((original, posicion) => {
      const b = document.createElement("button");
      b.type = "button";
      const elegida = respuestas[actual] === original;
      b.className = "choice" + (elegida ? " selected" : "");
      b.setAttribute("aria-pressed", String(elegida));
      const letra = document.createElement("span");
      letra.className = "letter";
      letra.textContent = "ABCDEF"[posicion];
      const t = document.createElement("span");
      t.textContent = p.opciones[original];
      b.append(letra, t);
      b.addEventListener("click", () => { respuestas[actual] = original; $("pending").textContent = ""; dibujar(); });
      return b;
    }));
    $("prev").disabled = actual === 0;
    $("next").textContent = actual === N - 1 ? "Finalizar evaluación" : "Siguiente →";
  }

  function iniciar() {
    if (intentosRestantes() <= 0) return;
    attemptId = crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, "0")).join("");
    preguntas = sortear();
    respuestas = Array(preguntas.length).fill(null);
    actual = 0;
    dibujar();
    mostrar("quiz");
  }

  function finalizar() {
    const pendientes = respuestas.filter(v => v === null).length;
    if (pendientes) { $("pending").textContent = `Debes responder las ${pendientes} pregunta(s) pendiente(s) antes de finalizar.`; return; }
    const aciertos = preguntas.reduce((n, p, i) => n + (respuestas[i] === p.correcta ? 1 : 0), 0);
    progreso.saveQuiz(attemptId, preguntas.map((p, i) => ({ questionId: p.id, choice: respuestas[i] })), aciertos, { bankVersion: banco.version });

    const aprobado = aciertos >= reglas.aprobarUnidad;
    const quedan = intentosRestantes();
    const mostrarCorrectas = aprobado || quedan <= 0;
    $("score").textContent = `${fmt(aciertos * 100 / N)} / 100 puntos`;
    $("hits").textContent = aciertos;
    $("misses").textContent = N - aciertos;
    $("summary").textContent = aprobado
      ? `Aprobada (mínimo ${Math.round(reglas.aprobarUnidad * 100 / N)}%). Puedes avanzar a la siguiente unidad si existe.`
      : `No aprobada. Necesitas ${reglas.aprobarUnidad} de ${N} aciertos.` + (quedan > 0 ? " Repasa el material antes de tu siguiente intento." : "");
    $("review-note").textContent = mostrarCorrectas ? "" : "Las respuestas correctas se mostrarán cuando apruebes o al terminar tus intentos.";

    $("review").replaceChildren(...preguntas.map((p, i) => {
      const caja = document.createElement("div");
      caja.className = "review";
      const titulo = document.createElement("strong");
      titulo.textContent = `${i + 1}. ${p.categoria}`;
      const enunciado = document.createElement("p");
      enunciado.textContent = p.enunciado;
      const mia = document.createElement("p");
      const bien = respuestas[i] === p.correcta;
      mia.className = bien ? "good" : "bad";
      mia.textContent = `Tu respuesta: ${p.opciones[respuestas[i]]} · ${bien ? "Correcta" : "Incorrecta"}`;
      caja.append(titulo, enunciado, mia);
      if (mostrarCorrectas) {
        const correcta = document.createElement("p");
        correcta.textContent = "Respuesta adecuada: " + p.opciones[p.correcta];
        const porque = document.createElement("p");
        porque.className = "muted";
        porque.textContent = p.explicacion || "";
        caja.append(correcta, porque);
      }
      return caja;
    }));
    mostrar("result");
  }

  // ---------- Arranque ----------
  if (!curso || !unidad || !progreso) {
    $("load-error").hidden = false;
    return;
  }
  textos();
  intentosRestantes();

  $("start").addEventListener("click", iniciar);
  $("retry").addEventListener("click", iniciar);
  $("prev").addEventListener("click", () => { if (actual > 0) { actual--; dibujar(); } });
  $("next").addEventListener("click", () => {
    if (respuestas[actual] === null) { $("pending").textContent = "Selecciona una respuesta antes de continuar."; return; }
    if (actual === N - 1) finalizar();
    else { actual++; dibujar(); }
  });
  window.addEventListener("pageshow", intentosRestantes);

  const script = document.createElement("script");
  script.src = `../../data/banco/und-${unidadId}.js`;
  script.onload = () => {
    banco = window.INFOP_BANCOS?.[unidadId];
    if (!banco?.preguntas?.length || banco.preguntas.filter(p => p.activa !== false).length < N) {
      $("load-error").textContent = `El banco de la Unidad ${unidadId} necesita al menos ${N} preguntas activas.`;
      $("load-error").hidden = false;
      return;
    }
    intentosRestantes();
  };
  script.onerror = () => { $("load-error").hidden = false; };
  document.body.append(script);
})();
