"use strict";
/* Libro por capítulos: lectura continua con pestañas fijas, numeral por capítulo,
   barra de progreso de lectura y caso «En la sucursal» destacado.
   Mejora progresiva: sin JavaScript (o al imprimir / generar el PDF) se ve el libro completo. */
(() => {
  const content = document.querySelector(".layout .content");
  if (!content) return;
  const secs = [...content.querySelectorAll(":scope > section.section")];
  if (secs.length < 2) return;
  const unit = location.pathname.split("/").slice(-2, -1)[0] || "unidad";
  const key = "infop.bioseguridad.v1.libro." + unit;
  const links = [...document.querySelectorAll(".toc nav a[href^='#']")];
  const root = document.documentElement;
  root.classList.add("libro-cap");

  // Numeral por capítulo (se dibuja con CSS: no entra en el texto ni en el PDF).
  secs.forEach((s, i) => { s.dataset.num = String(i + 1).padStart(2, "0"); });

  // Casos «En la sucursal» como recuadro destacado con etiqueta lateral.
  secs.forEach(s => {
    s.querySelectorAll("h3").forEach(h => {
      if (!/sucursal/i.test(h.textContent)) return;
      const box = document.createElement("div");
      box.className = "caso";
      h.before(box);
      box.append(h);
      const body = document.createElement("div");
      box.append(body);
      while (box.nextElementSibling && box.nextElementSibling.tagName === "P") body.append(box.nextElementSibling);
    });
  });

  // Barra de progreso de lectura.
  const bar = document.createElement("div");
  bar.className = "libro-progreso";
  bar.setAttribute("aria-hidden", "true");
  bar.innerHTML = "<i></i>";
  document.body.prepend(bar);
  const fill = bar.firstChild;

  // Capítulos ya recorridos (solo en este navegador).
  let seen = new Set();
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "[]");
    if (Array.isArray(raw)) seen = new Set(raw.filter(x => typeof x === "string"));
  } catch { /* sin almacenamiento: no pasa nada */ }
  const save = () => { try { localStorage.setItem(key, JSON.stringify([...seen])); } catch { /* nada */ } };

  const live = document.createElement("p");
  live.className = "sr-only";
  live.setAttribute("role", "status");
  content.append(live);

  let cur = -1;
  function autoCompletar() {
    const btn = document.getElementById("read-done");
    if (btn && !btn.disabled && window.INFOPProgress && !INFOPProgress.done("material")) btn.click();
  }
  function paint() {
    links.forEach(a => {
      const id = a.getAttribute("href").slice(1);
      const on = secs[cur] && id === secs[cur].id;
      a.classList.toggle("on", !!on);
      a.classList.toggle("vista", !on && seen.has(id));
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }
  function update() {
    const max = document.documentElement.scrollHeight - innerHeight;
    fill.style.width = (max > 0 ? Math.min(100, Math.max(0, scrollY / max * 100)) : 0) + "%";
    let i = 0;
    secs.forEach((s, k) => { if (s.getBoundingClientRect().top <= 140) i = k; });
    if (max > 0 && scrollY >= max - 4) i = secs.length - 1;
    if (i !== cur) {
      cur = i;
      seen.add(secs[i].id);
      // Al llegar al último capítulo la lectura se marca sola.
      if (i === secs.length - 1) autoCompletar();
      save();
      paint();
      live.textContent = "Capítulo " + (i + 1) + " de " + secs.length + ": " + (secs[i].querySelector("h2")?.textContent || "");
      const a = links.find(l => l.getAttribute("href") === "#" + secs[i].id);
      const nav = a && a.parentElement;
      if (nav && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = a.offsetLeft - nav.clientWidth / 2 + a.offsetWidth / 2;
    }
  }
  let tick = false;
  const onScroll = () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; update(); }); } };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);

  // Las pestañas llevan al capítulo y mueven el foco para lectores de pantalla.
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  links.forEach(a => a.addEventListener("click", e => {
    const s = secs.find(x => "#" + x.id === a.getAttribute("href"));
    if (!s) return;
    e.preventDefault();
    s.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    if (history.replaceState) history.replaceState(null, "", "#" + s.id);
    const h = s.querySelector("h2");
    if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }));

  // Estado visual de la lista de verificación.
  content.querySelectorAll(".check select").forEach(sel => {
    const set = () => { sel.dataset.v = sel.value; };
    sel.addEventListener("change", set);
    set();
  });

  // «Comenzar a estudiar» y «Descargar» siguen funcionando; aquí solo se pinta el estado inicial.
  update();
  paint();
})();
