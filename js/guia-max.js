"use strict";
/*
 * Guía con Max: juego de 5 retos para quien lleva un curso virtual por primera vez,
 * y ayudas paso a paso en las páginas de cada unidad.
 *
 * La persona practica sobre la interfaz real: Max ilumina un elemento y espera a que lo toque.
 * Cada reto superado construye una parte de la caseta de Max. No modifica el progreso ni la nota.
 * Los textos usan las reglas de data/curso.js, así que sirve para cualquier curso de la plantilla.
 */
(() => {
  const curso = window.INFOP_CURSO, P = window.INFOPProgress, M = window.INFOPMax;
  if (!curso || !P || !M) return;
  const { el, icono, img } = M;
  const CLAVE = P.prefix + "guia-max";
  const ev = curso.evaluacion;
  const RETOS = 5;
  const leer = () => { try { return localStorage.getItem(CLAVE); } catch { return "sin-guardado"; } };
  const guardar = v => { try { localStorage.setItem(CLAVE, v); } catch { /* sin almacenamiento */ } };
  window.INFOPGuia = { hecha: () => leer() === "hecha" };
  window.dispatchEvent(new CustomEvent("infop:guia"));

  // ---------- Motor: panel de Max + foco sobre un elemento ----------
  const foco = el("div", { class: "guia-foco", "aria-hidden": "true" });
  const llavero = el("ol", { class: "llavero" });
  const titulo = el("h2", { id: "guia-titulo", tabindex: "-1" });
  const cuerpo = el("div", { class: "guia-cuerpo", id: "guia-cuerpo" });
  const respuesta = el("p", { class: "guia-respuesta", role: "status" });
  const pie = el("div", { class: "guia-pie" });
  const foto = el("img", { class: "guia-max", alt: "" });
  const salir = el("button", { type: "button", class: "max-cerrar", "aria-label": "Salir de la guía" }, icono("i-close"));
  const panel = el("div", { class: "guia-panel", role: "dialog", "aria-modal": "true", "aria-labelledby": "guia-titulo", "aria-describedby": "guia-cuerpo" },
    foto, el("div", { class: "guia-caja" }, llavero, titulo, cuerpo, respuesta, pie, salir));
  const flecha = el("div", { class: "guia-flecha", "aria-hidden": "true" });
  flecha.innerHTML = '<svg viewBox="0 0 60 66"><path d="M20 4h20v28h15L30 62 5 32h15z"/></svg>';
  const capa = el("div", { class: "guia" }, foco, flecha, panel);
  let senal = null;
  let activo = false, blanco = null, alTocar = null, llaves = 0, origen = null, conLlaves = false;

  const visible = n => n && n.getClientRects().length > 0 && !n.disabled;
  const enfocables = () => [...panel.querySelectorAll("button,a[href]")].filter(visible)
    .concat(alTocar && blanco ? (blanco.matches("button,a") ? [blanco] : [...blanco.querySelectorAll("button,a")]).filter(visible) : []);

  function situar() {
    if (!activo) return;
    capa.classList.toggle("con-foco", Boolean(blanco));
    flecha.hidden = !(blanco && alTocar);
    if (!blanco) { panel.style.cssText = ""; return; }
    const r = blanco.getBoundingClientRect(), m = 8;
    Object.assign(foco.style, { left: r.left - m + "px", top: r.top - m + "px", width: r.width + 2 * m + "px", height: r.height + 2 * m + "px" });
    // Coloca el panel donde menos tape lo iluminado.
    const w = panel.offsetWidth, h = panel.offsetHeight, g = 20, W = innerWidth, H = innerHeight;
    const lim = (v, a, b) => Math.max(a, Math.min(b, v));
    const opciones = [
      [lim(r.left + r.width / 2 - w / 2, 12, W - w - 12), H - h - 12],
      [r.right + g, lim(r.top, 12, H - h - 12)],
      [r.left - w - g, lim(r.top, 12, H - h - 12)],
      [lim(r.left + r.width / 2 - w / 2, 12, W - w - 12), 12],
    ].filter(([x]) => x >= 8 && x + w <= W - 8);
    const tapa = ([x, y]) => Math.max(0, Math.min(x + w, r.right + m) - Math.max(x, r.left - m)) * Math.max(0, Math.min(y + h, r.bottom + m) - Math.max(y, r.top - m));
    const [x, y] = opciones.reduce((a, b) => tapa(b) < tapa(a) ? b : a);
    panel.style.cssText = `left:${x}px;top:${y}px;right:auto;bottom:auto;transform:none`;
    if (flecha.hidden) return;
    // La flecha rebota junto a lo que hay que tocar, en el lado que quede libre.
    const q = (senal || blanco).getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2;
    const lados = q.height < 90
      ? [["izq", q.right + 14, cy - 30], ["abajo", cx - 30, q.top - 78], ["arriba", cx - 30, q.bottom + 14]]
      : [["abajo", cx - 30, cy - 40]];
    const libre = ([, fx, fy]) => fx > 0 && fy > 0 && fx + 64 < W && fy + 66 < H && !(fx < x + w && fx + 64 > x && fy < y + h && fy + 66 > y);
    const [lado, fx, fy] = lados.find(libre) || lados[0];
    flecha.dataset.lado = lado; flecha.style.left = fx + "px"; flecha.style.top = fy + "px";
  }

  /** Párrafo cuyas palabras aparecen una tras otra, como si Max hablara. El texto completo está desde el inicio. */
  let palabras = 0;
  function hablar(texto, i) {
    if (i === 0) palabras = 0;
    return el("p", {}, (texto.match(/\S+\s*/g) || []).map(t => { const s = el("span", { class: "voz" }, t); s.style.animationDelay = `${palabras++ * 38}ms`; return s; }));
  }

  /** Muestra un paso. objetivo: nodo a iluminar; tocar(evento): se llama cuando la persona lo pulsa. */
  function paso({ t, texto, pose = "guia", objetivo = null, apuntar = null, tocar = null, contenido = [], botones = [], grande = false }) {
    blanco = objetivo; alTocar = tocar; senal = apuntar;
    titulo.textContent = t;
    cuerpo.replaceChildren(...[].concat(texto).map(hablar), ...contenido);
    respuesta.textContent = ""; respuesta.className = "guia-respuesta";
    pie.replaceChildren(...botones.map(([rotulo, accion, secundario]) => {
      const b = el("button", { type: "button", class: secundario ? "ghost-btn" : "primary-btn" }, rotulo);
      b.onclick = accion; return b;
    }));
    foto.src = img(pose);
    foto.classList.remove("entra"); void foto.offsetWidth; foto.classList.add("entra");
    panel.classList.toggle("grande", grande);
    if (objetivo) {
      const alto = objetivo.getBoundingClientRect().height;
      objetivo.scrollIntoView({ block: alto > innerHeight * .45 ? "start" : "center", behavior: "instant" });
      if (alto > innerHeight * .45) scrollBy({ top: -90, behavior: "instant" });
    }
    situar(); requestAnimationFrame(situar);
    titulo.focus({ preventScroll: true });
  }
  function decir(texto, bien) {
    respuesta.textContent = texto;
    respuesta.className = "guia-respuesta " + (bien === null ? "nota" : bien ? "bien" : "mal");
    if (bien === false) foto.src = img("piensa");
    situar();
  }
  function pintarLlaves() {
    llavero.hidden = !conLlaves;
    llavero.setAttribute("aria-label", `Partes construidas: ${llaves} de ${RETOS}`);
    llavero.replaceChildren(...Array.from({ length: RETOS }, (_, i) => el("li", { class: i < llaves ? "ganada" : "" }, icono("i-hammer"))));
  }
  function ganar(n, texto, sigue) {
    llaves = Math.max(llaves, n); pintarLlaves();
    llavero.children[n - 1]?.classList.add("nueva");
    paso({ t: `¡Pusiste ${PARTES[n - 1]}!`, texto, pose: "pulgar", contenido: [obra(n, true)], botones: [["Continuar", sigue]] });
    llavero.children[n - 1]?.classList.add("nueva");
  }

  // ---------- La caseta de Max: dibujo vectorial en perspectiva isométrica ----------
  const PARTES = ["el piso", "las paredes", "el techo", "la puerta y las ventanas", "el letrero"];
  function obra(n, estrena) {
    const E = 21, pt = (x, y, z = 0) => `${(150 + (x - y) * E * .866).toFixed(1)},${(62 + (x + y) * E * .5 - z * E).toFixed(1)}`;
    const cara = (c, ...p) => `<polygon class="${c}" points="${p.map(q => pt(...q)).join(" ")}"/>`;
    const caja = (c, x0, y0, x1, y1, z0, z1) =>
      cara(c + " izq", [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]) +
      cara(c + " der", [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]) +
      cara(c + " sup", [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    const A = [.8, .8, 2.5], B = [5.2, .8, 2.5], C = [5.2, 5.2, 2.5], D = [.8, 5.2, 2.5], T = [3, 3, 4.5];
    const mata = (x, y) => { const [a, b] = pt(x, y, .3).split(","); return `<circle class="mata" cx="${a}" cy="${b}" r="7"/><circle class="mata clara" cx="${+a + 5}" cy="${+b + 2}" r="5"/>`; };
    const partes = [
      caja("losa", .9, .9, 5.1, 5.1, 0, .25),
      caja("muro", 1.2, 1.2, 4.8, 4.8, .25, 2.5),
      cara("teja fondo", A, B, T) + cara("teja fondo", A, D, T) + cara("teja izq", D, C, T) + cara("teja der", B, C, T),
      cara("puerta", [2.5, 4.8, .25], [3.5, 4.8, .25], [3.5, 4.8, 1.9], [2.5, 4.8, 1.9]) +
        cara("vidrio", [4.8, 1.7, 1.05], [4.8, 2.7, 1.05], [4.8, 2.7, 1.95], [4.8, 1.7, 1.95]) + cara("vidrio", [4.8, 3.3, 1.05], [4.8, 4.3, 1.05], [4.8, 4.3, 1.95], [4.8, 3.3, 1.95]),
      (() => { const [a, b] = pt(.9, 5.7).split(",").map(Number); return `<path class="poste" d="M${a} ${b}v-46"/><rect class="letrero" x="${a - 31}" y="${b - 66}" width="62" height="25" rx="6"/><text x="${a}" y="${b - 48.500}">MAX</text>`; })() + mata(.6, 5.4) + mata(5.5, .7),
    ];
    const dibujo = el("div", { class: "obra" + (estrena && n === RETOS ? " inaugura" : ""), role: "img", "aria-label": `Caseta de Max: ${n} de ${RETOS} partes construidas` });
    dibujo.innerHTML = `<svg viewBox="${n < 2 ? "0 46 300 162" : "0 0 300 208"}" aria-hidden="true">${caja("suelo", 0, 0, 6, 6, -.35, 0)}` +
      `<g class="trazo">${[1, 2, 3, 4, 5].map(i => `<path d="M${pt(i, 0)}L${pt(i, 6)}M${pt(0, i)}L${pt(6, i)}"/>`).join("")}</g>` +
      partes.slice(0, n).map((h, i) => `<g class="parte${estrena && i === n - 1 ? " cae" : ""}">${h}</g>`).join("") + "</svg>";
    return dibujo;
  }

  function abrir(juego) {
    if (!activo) origen = document.activeElement;
    activo = true; conLlaves = juego; llaves = 0;
    pintarLlaves();
    document.body.append(capa);
    document.documentElement.classList.add("guia-abierta");
  }
  function cerrar() {
    activo = false; blanco = alTocar = null;
    capa.remove();
    document.documentElement.classList.remove("guia-abierta");
    document.querySelector(".nav-guia") && document.getElementById("sidebar")?.classList.remove("open");
    const f = document.getElementById("sidebar-backdrop"); if (f) f.hidden = true;
    document.getElementById("menu-toggle")?.setAttribute("aria-expanded", "false");
    if (origen?.isConnected) origen.focus({ preventScroll: true });
    window.dispatchEvent(new CustomEvent("infop:guia"));
  }
  salir.onclick = () => { if (!leer()) guardar("vista"); cerrar(); };

  // Mientras la guía está abierta solo responden el panel y el elemento iluminado.
  document.addEventListener("click", e => {
    if (!activo || panel.contains(e.target)) return;
    const dentro = blanco?.contains(e.target);
    if (dentro && alTocar) {
      if (e.clientX) { const o = el("span", { class: "guia-onda" }); o.style.left = e.clientX + "px"; o.style.top = e.clientY + "px"; capa.append(o); setTimeout(() => o.remove(), 600); }
      if (alTocar(e) === true) return; // true: dejar que la interfaz haga lo suyo
    } else { // tocó otra cosa: la flecha insiste
      capa.classList.remove("insiste"); void capa.offsetWidth; capa.classList.add("insiste");
    }
    e.preventDefault(); e.stopPropagation();
  }, true);
  document.addEventListener("keydown", e => {
    if (!activo) return;
    if (e.key === "Escape") { e.stopPropagation(); salir.click(); return; }
    if (e.key.startsWith("Arrow")) { e.stopPropagation(); return; }
    if (e.key !== "Tab") return;
    const lista = enfocables(), i = lista.indexOf(document.activeElement);
    e.preventDefault();
    lista[(i + (e.shiftKey ? -1 : 1) + lista.length) % lista.length]?.focus({ preventScroll: true });
  }, true);
  addEventListener("resize", situar);
  new ResizeObserver(situar).observe(panel); // el globo cambia de alto al cargar la imagen o dar una pista
  addEventListener("scroll", situar, { passive: true, capture: true });

  const barajar = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

  // ---------- El juego (página principal) ----------
  const movil = () => visible(document.getElementById("menu-toggle"));
  const nav = v => document.querySelector(`.nav-link[data-view="${v}"]`);

  /** Pide ir a una vista usando el menú real; en el teléfono primero hay que abrirlo. */
  function irPorMenu(vista, t, texto, listo) {
    const elegir = () => paso({ t, texto, pose: "presenta", objetivo: nav(vista),
      tocar: () => { setTimeout(listo, 60); return true; } });
    if (!movil()) return elegir();
    paso({ t, texto: "En el teléfono el menú está guardado en este botón de tres rayas. Tócalo para abrirlo.", pose: "presenta",
      objetivo: document.getElementById("menu-toggle"),
      tocar: () => { setTimeout(elegir, 260); return true; } });
  }

  function bienvenida() {
    abrir(false);
    paso({ t: "¡Hola! Soy Max", grande: true, pose: "saluda",
      texto: ["¿Es tu primera vez en un curso virtual? Ayúdame a construir mi caseta y aprendes a usarlo.",
        `Son ${RETOS} retos cortos. No afectan tu nota.`],
      contenido: [obra(0)],
      botones: [["¡A construir!", jugar], ["Ya sé usarlo", () => salir.click(), true]] });
  }

  function jugar() {
    abrir(true);
    window.INFOPNavigation?.ir("inicio");
    reto1();
  }
  function reto1() {
    irPorMenu("unidades", "Reto 1: el menú", "Con este menú te mueves por el curso. Toca «Unidades».", () =>
      ganar(1, "El menú siempre está ahí. Si te pierdes, toca «Inicio» y vuelves al comienzo.", reto2));
  }
  function reto2() {
    const lista = document.getElementById("lista-unidades");
    const hayCandado = curso.unidades.some(u => !P.unlocked(u.id));
    paso({ t: "Reto 2: las unidades", pose: "mapa", objetivo: lista,
      apuntar: [...lista.children].find(c => c.getAttribute("aria-disabled") !== "true")?.querySelector(".unit-cta"),
      texto: hayCandado ? "El curso se divide en unidades y algunas tienen candado. Toca una que ya puedas abrir." : "El curso se divide en unidades. Toca cualquiera de ellas.",
      tocar: e => {
        const c = e.target.closest(".unit-card");
        if (!c) return;
        if (c.getAttribute("aria-disabled") === "true") decir("Esa tiene candado: se abre al aprobar la unidad anterior. Prueba con otra.", false);
        else ganar(2, "Así se entra a una unidad. Las demás se abren cuando apruebas la anterior.", reto3);
      } });
  }
  function reto3() {
    const R = curso.recursos;
    const PARA = { presentacion: "te presenta el tema", material: "lees con detalle", juego: "practicas sin nota", evaluacion: "demuestras lo aprendido" };
    let n = 0;
    const hueco = el("ol", { class: "guia-orden", "aria-label": "Tu orden" }, R.map((_, i) => el("li", {}, String(i + 1))));
    const fichas = el("div", { class: "guia-fichas", role: "group", "aria-label": "Pasos para ordenar" }, barajar(R).map(r => {
      const b = el("button", { type: "button" }, icono(r.icono), r.corto);
      b.onclick = () => {
        if (r !== R[n]) { decir(n === 0 ? "Aún no. Piensa: ¿con cuál conocerías el tema por primera vez?" : n === R.length - 1 ? "Revisa otra vez." : "Todavía no. Primero aprende, luego practica y al final te evalúas.", false); return; }
        hueco.children[n].replaceChildren(icono(r.icono), r.corto); hueco.children[n].className = "puesta";
        b.disabled = true; n++;
        foto.src = img("libros");
        decir(`Bien: con «${r.corto}» ${PARA[r.tipo] ?? "avanzas"}.`, true);
        if (n === R.length) setTimeout(() => activo && ganar(3, "Ese es el orden en cada unidad: conoces, lees, practicas y te evalúas.", reto4), 900);
        else fichas.querySelector("button:enabled")?.focus({ preventScroll: true });
      };
      return b;
    }));
    paso({ t: "Reto 3: los pasos de cada unidad", pose: "libros", texto: `Cada unidad tiene ${R.length} pasos. Tócalos en el orden en que aprenderías mejor.`, contenido: [fichas, hueco] });
  }
  function reto4() {
    let elegida = null;
    const N = ev.preguntasPorIntento, A = ev.aprobarUnidad;
    const valores = [...new Set([Math.max(1, A - 3), A, N])];
    const correcta = A;
    const ops = el("div", { class: "guia-opciones", role: "group", "aria-label": "Opciones" }, valores.map((v, i) => {
      const b = el("button", { type: "button", "aria-pressed": "false" }, el("span", {}, "ABC"[i]), `${v} de ${N}`);
      b.onclick = () => { elegida = v; ops.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); foto.src = img("evalua"); decir("Puedes cambiarla. Cuando estés seguro, pulsa «Siguiente».", null); };
      return b;
    }));
    paso({ t: "Reto 4: la evaluación", pose: "evalua",
      texto: "Las preguntas se responden así: eliges una opción y luego pulsas «Siguiente». Practica con esta: ¿cuántos aciertos necesitas para aprobar una unidad?",
      contenido: [ops],
      botones: [["Siguiente", () => {
        if (elegida === null) decir("Primero toca una de las opciones.", false);
        else if (elegida !== correcta) decir(`No es esa. Pista: necesitas el ${Math.round(A * 100 / N)} % de las preguntas.`, false);
        else ganar(4, `Exacto: ${A} de ${N}. Tienes ${ev.intentos} intentos por evaluación y se conserva el mejor.`, reto5);
      }]] });
  }
  function reto5() {
    irPorMenu("progreso", "Reto 5: tu avance", "Aquí ves cuánto llevas y tu nota. Toca «Mi progreso».", () => {
      const pregunta = () => {
        const ops = [["Cierro el curso y sigo otro día", true], ["Tengo que terminar todo hoy", false]];
        const caja = el("div", { class: "guia-opciones", role: "group", "aria-label": "Opciones" }, ops.map(([texto, ok], i) => {
          const b = el("button", { type: "button" }, el("span", {}, "AB"[i]), texto);
          b.onclick = () => ok
            ? ganar(5, "Así es. En Moodle pulsa «Cerrar», arriba a la derecha. Tu avance queda guardado en este navegador: vuelve desde el mismo equipo para retomarlo.", final)
            : decir("No hace falta. Tu avance se guarda solo.", false);
          return b;
        }));
        paso({ t: "Reto 5: tu avance", pose: "piensa", texto: "Última pregunta: se te hizo tarde y aún no terminas. ¿Qué haces?", contenido: [caja] });
      };
      paso({ t: "Reto 5: tu avance", pose: "presenta", objetivo: document.querySelector(".prog-summary"),
        texto: "La barra sube con cada paso que completas. Al lado está tu nota acumulada.", botones: [["Entendido", pregunta]] });
    });
  }
  function final() {
    guardar("hecha");
    window.dispatchEvent(new CustomEvent("infop:guia"));
    paso({ t: "¡Ya sabes usar el curso!", grande: true, pose: "salta",
      texto: "Terminamos la caseta y ganaste tu primera insignia. Si olvidas algo, toca «Guía con Max» en el menú.", contenido: [obra(RETOS)],
      botones: [["Empezar el curso", () => { cerrar(); window.INFOPNavigation?.ir("bienvenida"); }],
        ["Volver al inicio", () => { cerrar(); window.INFOPNavigation?.ir("inicio"); }, true]] });
    M.confeti(capa);
  }

  // ---------- Ayuda de cada página de la unidad ----------
  const $ = q => [...document.querySelectorAll(q)].find(visible);
  const AYUDAS = {
    "index.html": () => [
      [".unidad-recursos", "Los pasos de la unidad", `Son ${curso.recursos.length} y van en orden. El que te toca ahora está marcado con «Sigue aquí».`],
      [".unidad-seccion .unit-meter", "Tu avance", "Esta barra sube cada vez que completas un paso."],
      [".unidad-volver", "Volver", "Con este botón regresas a la página principal del curso."]],
    "presentacion.html": () => [
      ["#player .stage", "La diapositiva", "Aquí aparece el contenido. Léelo con calma."],
      ["#next", "Avanzar", "Pulsa «Siguiente» para pasar a otra diapositiva. En una computadora también sirven las flechas del teclado."],
      ["#full", "Ver más grande", "Este botón muestra la presentación en pantalla completa."],
      ["main details summary", "Leer el texto", "Si te cuesta leer la diapositiva, aquí abres el mismo contenido como texto."]],
    "material.html": () => [
      [".toc nav", "Los capítulos", "Toca un capítulo para ir directo a él. Los que ya viste quedan marcados."],
      [".hero .actions", "Guardar una copia", "Puedes descargar el libro en PDF para estudiar sin conexión."]],
    "juego.html": () => [
      [".board", "El juego", "Lee la situación y elige o marca tu respuesta. Al comprobar, verás si acertaste y por qué."],
      ["#restart", "Empezar otra vez", "Puedes repetirlo las veces que quieras. No da nota."]],
    "evaluacion.html": () => [
      ["#regla", "Cómo se aprueba", `Necesitas ${ev.aprobarUnidad} de ${ev.preguntasPorIntento} aciertos.`],
      ["#attempts-info", "Tus intentos", "Aquí ves cuántos te quedan. Se conserva tu mejor resultado."],
      ["#start", "Cuando estés listo", "Este botón inicia la evaluación. El intento se cuenta cuando pulsas «Finalizar evaluación»."]],
  };
  function ayudaPagina() {
    const pasos = (AYUDAS[location.pathname.split("/").pop() || "index.html"]?.() ?? []).map(([q, t, x]) => [$(q), t, x]).filter(([n]) => n);
    if (!pasos.length) return;
    abrir(false);
    const ver = i => paso({ t: pasos[i][1], texto: pasos[i][2], objetivo: pasos[i][0], pose: i === pasos.length - 1 ? "pulgar" : "presenta",
      botones: [[i === pasos.length - 1 ? "Entendido" : `Siguiente (${i + 1} de ${pasos.length})`, () => i === pasos.length - 1 ? cerrar() : ver(i + 1)]] });
    ver(0);
  }

  document.addEventListener("click", e => {
    const b = e.target.closest?.("[data-guia]");
    if (!b || activo) return;
    ({ abrir: bienvenida, jugar, pagina: ayudaPagina })[b.dataset.guia]?.();
  });

  // Primera visita: Max se presenta solo una vez, y solo si aún no hay avance.
  if (!P.current && !leer()) {
    const nuevo = P.units.every(u => P.activities.every(a => !P.done(a, u)));
    const ver = () => { if (nuevo) bienvenida(); };
    if (document.readyState === "complete") ver(); else addEventListener("load", ver, { once: true });
  }
})();
