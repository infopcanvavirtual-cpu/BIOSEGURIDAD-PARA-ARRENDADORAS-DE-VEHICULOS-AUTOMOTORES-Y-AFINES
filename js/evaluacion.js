"use strict";
/*
 * Motor del cuestionario (plantilla maestra). Lee la unidad de la carpeta (und-XX) y trabaja de dos formas:
 *
 * - Desde Moodle (con sesión LTI): el servidor elige las preguntas, cuenta los intentos y califica.
 *   Aquí solo llegan enunciados y opciones; las respuestas correctas llegan al aprobar o al agotar los intentos.
 * - Fuera de Moodle (GitHub Pages, Live Server): modo de práctica con data/banco/und-XX.js, que es público.
 *   Su resultado queda en el navegador y no cuenta para la nota.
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
  // Con sesión de Moodle (LTI), el servidor es quien cuenta intentos y califica.
  const lti = window.INFOPLti?.activa?.() ? window.INFOPLti : null;
  let bankVersion = 1, enviando = false;
  const BORRADOR = "infop.borrador.";      // respuestas marcadas de un intento abierto, por si se cierra la página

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
    $("nota-aporte").textContent = lti
      ? `Este cuestionario aporta 1/${curso.unidades.length} de la nota del curso. Cuenta tu mejor intento. Si cierras la página antes de finalizar, al volver continúas el mismo intento con las mismas preguntas.`
      : "Modo de práctica: el resultado queda solo en este navegador y no cuenta para la nota. Para la evaluación oficial, abre el curso desde Moodle.";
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
    // Mismo formato que entrega el servidor: las opciones ya van en el orden en que se muestran.
    return barajar(elegidas).map(p => {
      const orden = barajar(p.opciones.map((_, i) => i));
      return { ...p, opciones: orden.map(i => p.opciones[i]), correcta: orden.indexOf(p.correcta) };
    });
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
    $("start").disabled = quedan <= 0 || !(lti || banco);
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
    $("choices").replaceChildren(...p.opciones.map((opcion, posicion) => {
      const b = document.createElement("button");
      b.type = "button";
      const elegida = respuestas[actual] === posicion;
      b.className = "choice" + (elegida ? " selected" : "");
      b.setAttribute("aria-pressed", String(elegida));
      const letra = document.createElement("span");
      letra.className = "letter";
      letra.textContent = "ABCDEF"[posicion];
      const t = document.createElement("span");
      t.textContent = opcion;
      b.append(letra, t);
      b.addEventListener("click", () => { respuestas[actual] = posicion; guardarBorrador(); $("pending").textContent = ""; dibujar(); });
      return b;
    }));
    $("prev").disabled = actual === 0;
    $("next").textContent = actual === N - 1 ? "Finalizar evaluación" : "Siguiente →";
  }

  async function iniciar() {
    if (enviando || intentosRestantes() <= 0) return;
    let previas = null;
    $("load-error").hidden = true;
    if (lti) {
      ocupado(true);
      try {
        const e = await lti.api("/evaluaciones/" + unidadId, { method: "POST", body: "{}" });
        attemptId = e.attemptId; preguntas = e.preguntas; bankVersion = e.bankVersion;
        if (e.retomado) previas = leerBorrador();
      } catch (e) {
        $("load-error").textContent = mensajeDe(e, "No se pudo abrir la evaluación. Revisa tu conexión e inténtalo de nuevo.");
        $("load-error").hidden = false;
        return;
      } finally { ocupado(false); }
    } else {
      attemptId = crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, "0")).join("");
      preguntas = sortear();
      bankVersion = banco.version;
    }
    respuestas = previas ?? Array(preguntas.length).fill(null);
    actual = Math.max(0, respuestas.indexOf(null));
    $("pending").textContent = "";
    dibujar();
    mostrar("quiz");
  }

  function ocupado(si) {
    enviando = si;
    for (const id of ["start", "retry", "next", "prev"]) $(id).disabled = si;
    if (!si) { intentosRestantes(); $("prev").disabled = actual === 0; }
  }

  // ---------- Borrador de un intento abierto (solo con sesión de Moodle) ----------
  function guardarBorrador() {
    if (!lti) return;
    try { localStorage.setItem(BORRADOR + attemptId, JSON.stringify(respuestas)); } catch { /* sin almacenamiento */ }
  }
  function leerBorrador() {
    try {
      const r = JSON.parse(localStorage.getItem(BORRADOR + attemptId));
      const sirve = Array.isArray(r) && r.length === preguntas.length &&
        r.every((v, i) => v === null || (Number.isInteger(v) && v >= 0 && v < preguntas[i].opciones.length));
      return sirve ? r : null;
    } catch { return null; }
  }
  function borrarBorrador() {
    try { localStorage.removeItem(BORRADOR + attemptId); } catch { /* sin almacenamiento */ }
  }

  const mensajeDe = (e, sinRed) => e.estado === 401
    ? "Tu sesión de Moodle venció. Vuelve a abrir el curso desde Moodle; tu intento sigue abierto."
    : [400, 403, 409].includes(e.estado) ? e.message : sinRed;

  async function finalizar() {
    if (enviando) return;
    const pendientes = respuestas.filter(v => v === null).length;
    if (pendientes) { $("pending").textContent = `Debes responder las ${pendientes} pregunta(s) pendiente(s) antes de finalizar.`; return; }

    let r;
    if (lti) {
      ocupado(true);
      $("pending").textContent = "Enviando tus respuestas…";
      try {
        r = await lti.api("/intentos", { method: "POST", body: JSON.stringify({ attemptId, responses: respuestas }) });
      } catch (e) {
        $("pending").textContent = mensajeDe(e, "No se pudo conectar con la plataforma. Tus respuestas siguen aquí: pulsa «Finalizar evaluación» otra vez.");
        return;
      } finally { ocupado(false); }
      $("pending").textContent = "";
      borrarBorrador();
    } else {
      const aciertos = preguntas.reduce((n, p, i) => n + (respuestas[i] === p.correcta ? 1 : 0), 0);
      const aprobado = aciertos >= reglas.aprobarUnidad;
      const ver = aprobado || progreso.attemptsLeft(unidadId) <= 1;
      r = { aciertos, aprobado, revision: preguntas.map((p, i) => ({
        bien: respuestas[i] === p.correcta, elegida: respuestas[i], ...(ver && { correcta: p.correcta, explicacion: p.explicacion || "" }),
      })) };
    }
    progreso.saveQuiz(attemptId, preguntas.map((p, i) => ({ questionId: p.id, choice: respuestas[i] })), r.aciertos, { bankVersion, unidades: r.unidades });
    avisoNota(r);
    mostrarResultado(r);
  }

  function mostrarResultado({ aciertos, aprobado, revision }) {
    const quedan = intentosRestantes();
    $("score").textContent = `${fmt(aciertos * 100 / N)} / 100 puntos`;
    $("hits").textContent = aciertos;
    $("misses").textContent = N - aciertos;
    $("summary").textContent = aprobado
      ? `Aprobada (mínimo ${Math.round(reglas.aprobarUnidad * 100 / N)}%). Puedes avanzar a la siguiente unidad si existe.`
      : `No aprobada. Necesitas ${reglas.aprobarUnidad} de ${N} aciertos.` + (quedan > 0 ? " Repasa el material antes de tu siguiente intento." : "");
    $("review-note").textContent = revision.some(x => x.correcta !== undefined) ? "" : "Las respuestas correctas se mostrarán cuando apruebes o al terminar tus intentos.";

    $("review").replaceChildren(...preguntas.map((p, i) => {
      const x = revision[i];
      const caja = document.createElement("div");
      caja.className = "review";
      const titulo = document.createElement("strong");
      titulo.textContent = `${i + 1}. ${p.categoria}`;
      const enunciado = document.createElement("p");
      enunciado.textContent = p.enunciado;
      const mia = document.createElement("p");
      mia.className = x.bien ? "good" : "bad";
      mia.textContent = `Tu respuesta: ${p.opciones[x.elegida]} · ${x.bien ? "Correcta" : "Incorrecta"}`;
      caja.append(titulo, enunciado, mia);
      if (x.correcta !== undefined) {
        const correcta = document.createElement("p");
        correcta.textContent = "Respuesta adecuada: " + p.opciones[x.correcta];
        const porque = document.createElement("p");
        porque.className = "muted";
        porque.textContent = x.explicacion;
        caja.append(correcta, porque);
      }
      return caja;
    }));
    mostrar("result");
  }

  function avisoNota(r) {
    const el = $("envio");
    el.classList.toggle("hidden", !lti);
    if (!lti) return;
    const nota = fmt(r.nota);
    const aporte = `Cada unidad aporta hasta ${fmt(100 / curso.unidades.length)} puntos.`;
    el.textContent =
      r.envio === "enviado" ? `Intento registrado. Tu nota del curso en Moodle va en ${nota} de 100 puntos. ${aporte}` :
      r.envio === "pendiente" ? `Intento registrado. Tu nota del curso (${nota} de 100 puntos) se enviará a Moodle en unos minutos. ${aporte}` :
      `Intento registrado (nota del curso: ${nota} / 100). Esta actividad de Moodle no recibe calificaciones; avisa a tu instructor.`;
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
  window.addEventListener("infop:progreso", intentosRestantes);

  // Con sesión de Moodle el navegador nunca pide el banco: las preguntas llegan del servidor al comenzar.
  if (lti) return;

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
  script.onerror = () => {
    $("load-error").textContent = "No se pudieron cargar las preguntas. Si estás matriculado, abre el curso desde Moodle.";
    $("load-error").hidden = false;
  };
  document.body.append(script);
})();
