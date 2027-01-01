"use strict";
/*
 * Max, la mascota del INFOP: mensajes, reacciones y celebraciones en todas las páginas.
 * Solo presenta información; no cambia el progreso ni la nota.
 * Las imágenes están en assets/max/<pose>.webp.
 */
(() => {
  const curso = window.INFOP_CURSO;
  const P = window.INFOPProgress;
  const BASE = document.currentScript.src.replace(/js\/max\.js.*$/, "");
  const img = pose => `${BASE}assets/max/${pose}.webp`;
  const SVG = "http://www.w3.org/2000/svg";

  function el(tag, attrs = {}, ...hijos) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "class") n.className = v; else n.setAttribute(k, v === true ? "" : v);
    }
    n.append(...hijos.flat().filter(x => x !== null && x !== undefined && x !== false));
    return n;
  }
  function icono(id) {
    const s = document.createElementNS(SVG, "svg");
    s.setAttribute("class", "ico"); s.setAttribute("aria-hidden", "true");
    const u = document.createElementNS(SVG, "use");
    u.setAttribute("href", "#" + id); s.append(u);
    return s;
  }

  /** Franja con Max y un mensaje. Devuelve el nodo con .decir(texto, pose). */
  function franja(texto, pose, ...acciones) {
    const foto = el("img", { src: img(pose), alt: "", class: "max-foto" });
    const p = el("p", {}, texto);
    const caja = el("aside", { class: "max-franja", "aria-label": "Consejo de Max" }, foto,
      el("div", { class: "max-globo" }, el("strong", {}, "Max"), p, ...acciones));
    caja.decir = (t, nueva) => {
      p.textContent = t;
      if (nueva && !foto.src.endsWith(`/${nueva}.webp`)) foto.src = img(nueva);
      caja.classList.remove("salta"); void caja.offsetWidth; caja.classList.add("salta");
    };
    return caja;
  }

  /** Próxima actividad pendiente: { unidad, recurso, href, sinIntentos } o null si terminó. */
  function siguiente() {
    for (const u of curso.unidades) {
      if (!P.unlocked(u.id)) break;
      for (const r of curso.recursos) {
        if (P.done(r.tipo, u.id)) continue;
        return { unidad: u, recurso: r, href: `${BASE}unidades/und-${u.id}/${r.archivo}`,
          sinIntentos: r.tipo === "evaluacion" && P.attemptsLeft(u.id) <= 0 };
      }
    }
    return null;
  }

  // ---------- Aviso de logro ----------
  let aviso;
  function celebrar(titulo, texto, pose = "salta") {
    aviso?.remove();
    const cerrar = el("button", { type: "button", class: "max-cerrar", "aria-label": "Cerrar aviso" }, icono("i-close"));
    aviso = el("div", { class: "max-logro", role: "status" }, el("img", { src: img(pose), alt: "" }),
      el("div", {}, el("strong", {}, titulo), el("span", {}, texto)), cerrar);
    const este = aviso;
    cerrar.onclick = () => este.remove();
    document.body.append(aviso);
    setTimeout(() => este.remove(), 7000);
  }
  /** Confeti dorado, azul y blanco dentro de un contenedor. */
  function confeti(donde) {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const c = el("div", { class: "confeti", "aria-hidden": "true" }, Array.from({ length: 46 }, (_, i) => {
      const p = el("i", { class: ["oro", "cielo", "blanco"][i % 3] });
      p.style.cssText = `left:${Math.random() * 100}%;animation-delay:${Math.random() * .7}s;animation-duration:${1.8 + Math.random() * 1.4}s;--g:${Math.random() * 900 - 450}deg;--x:${Math.random() * 120 - 60}px`;
      return p;
    }));
    donde.prepend(c); setTimeout(() => c.remove(), 4200);
  }
  const NOMBRES = Object.fromEntries((curso?.recursos ?? []).map(r => [r.tipo, r.titulo]));
  window.addEventListener("infop:actividad", e => {
    const { unitId, activity } = e.detail;
    if (activity === "evaluacion") return; // el resultado ya tiene su propio mensaje
    const s = siguiente();
    celebrar(`${NOMBRES[activity]}: completada`,
      s && s.unidad.id === unitId ? `Sigue con: ${s.recurso.titulo}.` : "Ya puedes continuar con tu ruta.");
  });

  window.INFOPMax = { el, icono, img, franja, siguiente, celebrar, confeti, BASE };
  if (!curso || !P) return;

  // ---------- Mensajes por página ----------
  const archivo = location.pathname.split("/").pop() || "index.html";
  const enUnidad = Boolean(P.current);
  const unidad = curso.unidades.find(u => u.id === P.current);
  const ev = curso.evaluacion;
  const ayuda = () => {
    const b = el("button", { type: "button", class: "max-ayuda", "data-guia": "pagina" }, "¿Cómo funciona esta página?");
    return b;
  };

  if (enUnidad && archivo === "index.html") {
    const hero = document.querySelector(".unidad-hero");
    hero?.append(el("img", { class: "unidad-max", src: img("presenta"), alt: "" }));
    const pasos = [...document.querySelectorAll(".unidad-recurso")];
    const f = franja("", "guia", ayuda());
    document.querySelector(".unidad-recursos")?.before(f);
    const pintar = () => {
      const s = siguiente();
      const mio = s?.unidad.id === unidad.id ? s : null;
      pasos.forEach((a, i) => a.classList.toggle("sigue", mio?.recurso === curso.recursos[i]));
      f.decir(
        mio?.sinIntentos ? "Ya usaste tus intentos en esta evaluación. Comunícate con tu instructor para saber cómo continuar." :
        mio ? `Hazlos en orden. Ahora te toca: ${mio.recurso.titulo}.` :
        "Completaste esta unidad. Puedes repasarla cuando quieras.", mio ? "guia" : "pulgar");
    };
    window.addEventListener("pageshow", pintar);
    pintar();
  }

  if (enUnidad && archivo === "presentacion.html") {
    document.querySelector("main>h1")?.after(franja("Avanza con «Siguiente» hasta la última diapositiva para que cuente como completada.", "pizarra", ayuda()));
  }

  if (enUnidad && archivo === "material.html") {
    document.querySelector(".wrap .hero")?.after(franja("Lee a tu ritmo. Cuando llegues al último capítulo, la lectura se marca sola.", "libros", ayuda()));
  }

  if (enUnidad && archivo === "juego.html") {
    const f = franja("Practica sin miedo: puedes equivocarte y volver a intentar. Este juego no da nota.", "juega", ayuda());
    document.querySelector(".board")?.before(f);
    const fb = document.getElementById("feedback");
    // Max reacciona a la retroalimentación que ya muestra cada juego.
    if (fb) new MutationObserver(() => {
      const t = fb.textContent;
      if (fb.classList.contains("fb-ok")) f.decir("¡Bien pensado! Lee por qué y sigue.", "pulgar");
      else if (fb.classList.contains("fb-bad") || /^Revisa|por corregir/.test(t)) f.decir("Casi. Lee la pista y prueba otra vez.", "piensa");
      else if (/completada|resuelto/i.test(t)) f.decir("¡Lo lograste! Ya puedes pasar a la evaluación.", "salta");
    }).observe(fb, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  }

  if (enUnidad && archivo === "evaluacion.html") {
    document.querySelector("#intro")?.prepend(franja(
      `Necesitas ${ev.aprobarUnidad} de ${ev.preguntasPorIntento} aciertos y tienes ${ev.intentos} intentos. Si aún no has leído el material, hazlo antes.`, "evalua", ayuda()));
    document.querySelector(".shell .hero")?.append(el("img", { class: "unidad-max", src: img("evalua"), alt: "" }));
    window.addEventListener("infop:quiz-attempt", e => {
      const n = e.detail.correctCount, quedan = P.attemptsLeft(unidad.id);
      const ok = n >= ev.aprobarUnidad;
      const ultima = unidad.id === curso.unidades[curso.unidades.length - 1].id;
      const texto = ok ? (ultima ? "¡Llegaste a la meta! Aprobaste la última unidad del curso." : "¡Aprobaste! Se abrió la siguiente unidad de tu ruta.") :
        quedan > 0 ? "Todavía no, pero te queda otro intento. Repasa el material y vuelve con calma." :
        "Se terminaron tus intentos. Comunícate con tu instructor para saber cómo continuar.";
      document.querySelector("#result .max-franja")?.remove();
      const acciones = ok && !ultima ? [el("a", { class: "max-ayuda", href: "../../index.html" }, "Ver mi ruta")] : [];
      document.querySelector("#result")?.prepend(franja(texto, ok ? "trofeo" : "piensa", ...acciones));
    });
  }
})();
