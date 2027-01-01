"use strict";
/* Portada: mapa de ruta (carretera), botón «Continuar», mensajes de Max e insignias.
   Todo se calcula con el progreso guardado; funciona con cualquier número de unidades. */
document.addEventListener("DOMContentLoaded", () => {
  const curso = window.INFOP_CURSO, P = window.INFOPProgress, M = window.INFOPMax;
  const mapa = document.getElementById("ruta-mapa");
  if (!curso || !P || !M || !mapa) return;
  const { el, icono } = M;
  const NS = "http://www.w3.org/2000/svg";
  const s = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  const U = curso.unidades, N = U.length;
  const hechas = id => P.activities.filter(a => P.done(a, id)).length;

  // Posición de cada parada en la carretera (0 a 1): salida, unidades y meta.
  const parada = i => i === 0 ? 0 : i > N ? 1 : i / (N + 0.55);

  let modo, via, largo, avance, carro;
  function trazar() {
    const nuevo = mapa.clientWidth < 620 ? "v" : "h";
    if (nuevo === modo) return;
    modo = nuevo;
    const n = N + 1;
    let d, W, H;
    if (modo === "h") {
      W = 1000; H = 185;
      const paso = (W - 110) / n; d = "M 50 110";
      for (let i = 0; i < n; i++) {
        const x = 50 + paso * i, y0 = i === 0 ? 110 : i % 2 ? 60 : 125, y1 = i === n - 1 ? 90 : i % 2 ? 125 : 60;
        d += ` C ${x + paso * .5} ${y0} ${x + paso * .5} ${y1} ${x + paso} ${y1}`;
      }
    } else {
      W = 330; H = 104 * n + 60;
      d = "M 46 30";
      for (let i = 0; i < n; i++) {
        const y = 30 + 104 * i, x0 = i % 2 ? 74 : 46, x1 = i % 2 ? 46 : 74;
        d += ` C ${x0} ${y + 52} ${x1} ${y + 52} ${x1} ${y + 104}`;
      }
    }
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, "aria-hidden": "true" });
    via = s("path", { d, class: "via" });
    avance = s("path", { d, class: "via-avance" });
    carro = s("g", { class: "carro" });
    carro.innerHTML = `<g class="carro-cuerpo"><rect x="-21" y="-12" width="42" height="24" rx="9"/><path d="M6-9c4 2 5 5 5 9s-1 7-5 9M-11-8c-2 2-3 5-3 8s1 6 3 8M-6-9H1M-6 9H1"/><path class="luz" d="M20-7v3m0 8v3"/></g>`;
    svg.append(via, s("path", { d, class: "via-linea" }), avance, carro);
    mapa.replaceChildren(svg);
    mapa.dataset.modo = modo;
    largo = via.getTotalLength();
    const punto = i => { const p = via.getPointAtLength(largo * parada(i)); return `left:${p.x / W * 100}%;top:${p.y / H * 100}%`; };

    const lista = el("ol", { class: "paradas" });
    lista.append(el("li", { class: "parada salida", style: punto(0) }, el("span", { class: "hito" }, icono("i-key")), el("span", { class: "rotulo" }, el("strong", {}, "Salida"))));
    U.forEach((u, i) => {
      const a = el("a", { class: "parada-enlace", href: `unidades/und-${u.id}/index.html` },
        el("span", { class: "hito" }), el("span", { class: "rotulo" }, el("strong", {}, `Unidad ${Number(u.id)}`), el("span", { class: "estado" })));
      lista.append(el("li", { class: "parada", "data-parada": u.id, style: punto(i + 1) }, a));
    });
    lista.append(el("li", { class: "parada meta", style: punto(N + 1) }, el("span", { class: "hito" }, icono("i-flag")), el("span", { class: "rotulo" }, el("strong", {}, "Meta"))));
    mapa.append(lista);
  }

  // Con "edificio" en las unidades se dibuja el terreno de Max; sin él, la carretera.
  const T = window.INFOPTerreno, conTerreno = Boolean(T?.sirve(curso));
  const pintarTerreno = conTerreno ? T.crear(mapa, M, curso, P) : null;
  if (conTerreno) document.querySelector("[data-titulo-mapa]").textContent = "La arrendadora de Max";

  function pintar() {
    const suma = U.reduce((t, u) => t + hechas(u.id) / P.activities.length, 0);
    const sig = M.siguiente();
    if (conTerreno) pintarTerreno(); else pintarRuta(suma, sig);
    pintarTextos(suma, sig);
  }

  function pintarRuta(suma, sig) {
    trazar();
    // Avance sobre la carretera: unidades completas + fracción de la actual.
    const k = Math.min(N, Math.floor(suma + 1e-9)), fr = suma - k;
    const t = suma >= N ? 1 : parada(k) + (parada(k + 1) - parada(k)) * fr;
    const L = largo * t, pos = via.getPointAtLength(L);
    const a = via.getPointAtLength(Math.max(0, L - 2)), b = via.getPointAtLength(Math.min(largo, L + 2));
    avance.style.strokeDasharray = `${L} ${largo}`;
    avance.style.visibility = L > 0 ? "visible" : "hidden";
    carro.setAttribute("transform", `translate(${pos.x} ${pos.y}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI})`);

    U.forEach(u => {
      const li = mapa.querySelector(`[data-parada="${u.id}"]`), enlace = li.firstChild;
      const libre = P.unlocked(u.id), ok = P.passed(u.id);
      li.dataset.estado = !libre ? "bloqueada" : ok ? "aprobada" : "abierta";
      li.querySelector(".hito").replaceChildren(!libre ? icono("i-lock") : ok ? icono("i-ok") : document.createTextNode(Number(u.id)));
      li.querySelector(".estado").textContent = !libre ? "Bloqueada" : ok ? "Aprobada" : `${hechas(u.id)} de ${P.activities.length} pasos`;
      if (libre) { enlace.href = `unidades/und-${u.id}/index.html`; enlace.removeAttribute("aria-disabled"); }
      else { enlace.removeAttribute("href"); enlace.setAttribute("aria-disabled", "true"); }
    });
    mapa.querySelector(".meta").dataset.estado = sig ? "bloqueada" : "aprobada";

  }

  function pintarTextos(suma, sig) {
    // Botón principal y saludo.
    const boton = document.getElementById("continuar"), saludo = document.getElementById("max-saludo");
    const nombre = window.INFOPLti?.nombre?.().trim().split(/\s+/)[0];
    const hola = nombre ? `Hola, ${nombre}.` : "¡Hola!";
    const foto = document.getElementById("portada-max");
    const poner = (texto, href, msg, pose) => {
      boton.querySelector("span").textContent = texto; boton.setAttribute("href", href);
      saludo.textContent = msg; if (!foto.src.endsWith(`/${pose}.webp`)) foto.src = M.img(pose);
    };
    if (!sig) poner("Ver mi progreso", "#progreso", `${hola} Completaste toda la ruta. ¡Felicidades!`, "trofeo");
    else if (suma === 0) poner("Comenzar el curso", "#bienvenida", `${hola} Soy Max y te acompaño en todo el curso. Empecemos por el video de bienvenida.`, "saluda");
    else if (sig.sinIntentos) poner("Ver mi progreso", "#progreso", `${hola} Usaste tus intentos en la Unidad ${Number(sig.unidad.id)}. Comunícate con tu instructor para continuar.`, "piensa");
    else poner(`Continuar: ${sig.recurso.titulo}`, sig.href, `${hola} Vas en la Unidad ${Number(sig.unidad.id)}. Tu siguiente paso es: ${sig.recurso.titulo}.`, "presenta");

    // Consejo en la vista de unidades.
    const hueco = document.getElementById("max-unidades");
    if (hueco) {
      if (!hueco.firstChild) hueco.append(M.franja("", "guia"));
      hueco.firstChild.decir(!sig ? "Ya aprobaste todas las unidades. Puedes repasarlas cuando quieras." :
        sig.sinIntentos ? "Hay una evaluación sin intentos disponibles. Comunícate con tu instructor." :
        `Te toca la Unidad ${Number(sig.unidad.id)}. ${N > 1 ? "Las que tienen candado se abren al aprobar la anterior." : ""}`, sig ? "guia" : "pulgar");
    }

    // Insignias.
    const guia = window.INFOPGuia?.hecha?.() ?? false;
    document.getElementById("guia-hecha").hidden = !guia;
    document.getElementById("acceso-guia").classList.toggle("lista", guia);
    document.querySelector('#acceso-guia [data-guia="jugar"]').textContent = guia ? "Jugar otra vez" : "Jugar la guía";
    const ins = [{ n: "Conoce la plataforma", d: "Completa la guía con Max", ok: guia, i: "i-hammer" },
      ...U.map(u => ({ n: `Unidad ${Number(u.id)} aprobada`, d: "Aprueba su evaluación", ok: P.passed(u.id), i: "i-award" })),
      { n: "Ruta completa", d: "Termina todas las actividades", ok: !sig, i: "i-flag" }];
    document.getElementById("lista-insignias")?.replaceChildren(...ins.map(x =>
      el("li", { class: x.ok ? "ganada" : "" }, el("span", { class: "medalla" }, icono(x.ok ? x.i : "i-lock")),
        el("strong", {}, x.n), el("span", {}, x.ok ? "Ganada" : x.d))));
  }

  document.getElementById("continuar").addEventListener("click", e => {
    const h = e.currentTarget.getAttribute("href");
    if (!h.startsWith("#")) return;
    e.preventDefault();
    window.INFOPNavigation?.ir(h.slice(1));
  });
  window.addEventListener("infop:progreso", pintar);
  window.addEventListener("infop:guia", pintar);
  if (!conTerreno) new ResizeObserver(() => { if (mapa.clientWidth && (mapa.clientWidth < 620 ? "v" : "h") !== modo) pintar(); }).observe(mapa);
  pintar();

  // Llegó aquí porque intentó abrir una unidad bloqueada.
  const bloqueada = new URLSearchParams(location.search).get("blocked");
  if (bloqueada && U.some(u => u.id === bloqueada)) {
    M.celebrar(`La Unidad ${Number(bloqueada)} tiene candado`, "Se abre cuando apruebes la evaluación de la unidad anterior.", "alerta");
    history.replaceState(null, "", location.pathname + location.hash);
  }
});
