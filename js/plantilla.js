"use strict";
/*
 * Plantilla maestra: dibuja la portada y las páginas de unidad a partir de data/curso.js.
 * Para un curso nuevo no se toca este archivo; solo se cambian los datos.
 * Todo el texto se inserta con textContent (nunca innerHTML) para evitar inyección de HTML.
 */
(() => {
  const curso = window.INFOP_CURSO;
  if (!curso) { console.error("Falta data/curso.js"); return; }

  const SVG = "http://www.w3.org/2000/svg";

  /** Crea un elemento: h("li", {class: "x"}, "texto", otroNodo). */
  function h(tag, attrs = {}, ...hijos) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "dataset") Object.assign(el.dataset, v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const hijo of hijos.flat()) {
      if (hijo === undefined || hijo === null || hijo === false) continue;
      el.append(hijo instanceof Node ? hijo : document.createTextNode(String(hijo)));
    }
    return el;
  }

  function icono(id) {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("class", "ico");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(SVG, "use");
    use.setAttribute("href", "#" + id);
    svg.append(use);
    return svg;
  }

  /** Ilustración de línea de la unidad (campo "ilustracion" de data/curso.js). */
  function ilustracion(u, clase) {
    const svg = icono("il-" + (u.ilustracion || "vehiculo"));
    svg.setAttribute("class", "il " + clase);
    svg.setAttribute("viewBox", "0 0 320 150");
    return svg;
  }

  const horas = n => n === 1 ? "1 hora" : `${n} horas`;
  const numero = id => Number(id);
  const totalActividades = curso.unidades.length * curso.recursos.length;
  const ev = curso.evaluacion;

  function rellenarTextos(raiz = document) {
    const valores = {
      titulo: curso.titulo,
      tituloCorto: curso.tituloCorto,
      marca: curso.marca,
      lema: curso.lema,
      resumenActividades: `${totalActividades} actividades en ${curso.unidades.length} unidades · Avance guardado en este navegador.`,
      calculoAvance: `Se calcula con las ${totalActividades} actividades del curso (${curso.recursos.length} por unidad).`,
      calculoNota: `Cada cuestionario aporta 1/${curso.unidades.length} de la nota. Se conserva el mejor intento de cada unidad.`,
      pie: `INFOP Virtual · ${curso.tituloCorto}`,
    };
    raiz.querySelectorAll("[data-curso]").forEach(el => {
      const v = valores[el.dataset.curso];
      if (v !== undefined) el.textContent = v;
    });
    raiz.querySelectorAll("[data-curso-video]").forEach(el => {
      if (curso.videoBienvenida) el.src = curso.videoBienvenida;
      el.title = `Video de bienvenida al curso de ${curso.tituloCorto}`;
    });
  }

  // ---------- Portada (index.html) ----------
  function portada() {
    document.title = `${curso.tituloCorto} | INFOP Virtual`;
    rellenarTextos();

    const datos = document.getElementById("datos-curso");
    datos?.replaceChildren(
      h("li", {}, icono("i-layers"), h("div", {}, h("strong", {}, `${curso.unidades.length} unidades`), h("span", {}, "Formativas"))),
      h("li", {}, icono("i-clock"), h("div", {}, h("strong", {}, horas(curso.horas.total)), h("span", {}, `${curso.horas.teoricas} teóricas · ${curso.horas.practicas} prácticas`))),
      h("li", {}, icono("i-check"), h("div", {}, h("strong", {}, `${curso.recursos.length} recursos por unidad`), h("span", {}, curso.recursos.map(r => r.corto).join(", ")))),
    );

    const antes = document.getElementById("antes-de-comenzar");
    const item = (ico, fuerte, texto) =>
      h("li", {}, h("span", { class: "info-ico" }, icono(ico)), h("div", {}, h("strong", {}, fuerte), h("span", {}, texto)));
    antes?.replaceChildren(
      item("i-layers", `${curso.unidades.length} unidades`, `Cada una con ${listaNatural(curso.recursos.map(r => r.corto.toLowerCase()))}.`),
      item("i-clock", `${horas(curso.horas.total)} en total`, `${curso.unidades.map(u => u.horas.total + " h").join(" + ")}. Avanza a tu ritmo.`),
      item("i-check", `Aprueba con ${ev.aprobarUnidad} de ${ev.preguntasPorIntento}`,
        `${ev.intentos} intentos por evaluación; se conserva el mejor. Cada evaluación aprobada desbloquea la siguiente unidad.`),
      item("i-chart", "Tu avance se guarda", "En este navegador; puedes cerrar y retomar después."),
    );

    document.getElementById("lista-unidades")?.replaceChildren(...curso.unidades.map(u =>
      h("a", { class: "unit-card", href: `unidades/und-${u.id}/index.html` },
        ilustracion(u, "unit-art"),
        h("span", { class: "unit-num", "aria-hidden": "true" }, u.id),
        h("div", { class: "unit-main" },
          h("span", { class: "badge badge-ok" }, "Disponible"),
          h("strong", {}, u.titulo),
          h("span", {}, `${listaNatural(curso.recursos.map(r => r.corto))} · ${horas(u.horas.total)}.`),
          h("ul", { class: "chips", "aria-label": "Recursos" }, curso.recursos.map(r => h("li", {}, icono(r.icono), r.corto))),
          h("progress", { class: "unit-progress", dataset: { meter: u.id }, max: "100", value: "0", "aria-label": `Avance de la Unidad ${numero(u.id)}` }),
        ),
        h("em", { class: "unit-cta" }, "Abrir unidad ", icono("i-arrow")),
      )));

    document.getElementById("progreso-unidades")?.replaceChildren(...curso.unidades.map(u =>
      h("section", { class: "unit-progress-card", dataset: { unit: u.id }, "aria-labelledby": `pu-${u.id}` },
        h("header", {}, h("span", { class: "unit-num", "aria-hidden": "true" }, u.id), h("h2", { id: `pu-${u.id}` }, u.titulo)),
        h("div", { class: "unit-meter" }, h("label", {}, `Avance de la Unidad ${numero(u.id)} · `,
          h("span", { dataset: { count: u.id } }), h("progress", { dataset: { meter: u.id }, max: "100", value: "0" }))),
        h("p", { class: "unit-grade", dataset: { grade: u.id } }),
        h("ul", { class: "act-list" }, curso.recursos.map(r =>
          h("li", {}, h("span", { class: "act-name" }, h("span", { class: "act-ico" }, icono(r.icono)), r.corto), h("span", { dataset: { activity: r.tipo } })))),
      )));
  }

  // ---------- Página de unidad (unidades/und-XX/index.html) ----------
  function paginaUnidad(app) {
    const id = location.pathname.match(/\/und-(\d{2})\//)?.[1];
    const u = curso.unidades.find(x => x.id === id);
    if (!u) { app.replaceChildren(h("p", {}, "Unidad no encontrada en data/curso.js.")); return; }
    const n = numero(u.id);
    document.title = `Unidad ${u.id} | ${curso.tituloCorto} INFOP`;
    document.querySelector('meta[name="description"]')?.setAttribute("content", `Unidad ${u.id}: ${u.titulo} | INFOP Virtual`);

    const etiquetas = [horas(u.horas.total)];
    if (u.horas.teoricas) etiquetas.push(`${horas(u.horas.teoricas)} ${u.horas.teoricas === 1 ? "teórica" : "teóricas"}`);
    if (u.horas.practicas) etiquetas.push(`${horas(u.horas.practicas)} ${u.horas.practicas === 1 ? "práctica" : "prácticas"}`);

    app.replaceChildren(
      h("a", { class: "unidad-volver", href: "../../index.html" }, "← Volver al inicio del curso"),
      h("header", { class: "unidad-hero" },
        ilustracion(u, "unidad-art"),
        h("div", { class: "unidad-etiqueta" }, `INFOP Virtual · Unidad ${u.id}`),
        h("h1", {}, u.titulo),
        h("p", {}, u.descripcion),
        h("div", { class: "unidad-etiquetas", "aria-label": "Duración de la unidad" },
          etiquetas.map(t => h("span", { class: "unidad-duracion" }, t))),
      ),
      h("section", { class: "unidad-seccion", "aria-labelledby": "objetivos-titulo" },
        h("h2", { id: "objetivos-titulo" }, "Objetivos de aprendizaje"),
        h("div", { class: "unidad-objetivos" }, h("ul", {}, u.objetivosAprendizaje.map(o => h("li", {}, o)))),
      ),
      h("section", { class: "unidad-seccion", "aria-labelledby": "recursos-titulo" },
        h("h2", { id: "recursos-titulo" }, `Tus ${curso.recursos.length} pasos en esta unidad`),
        h("div", { class: "unidad-recursos" }, curso.recursos.map(r =>
          h("a", { class: "unidad-recurso", href: r.archivo },
            h("span", { class: "emoji", "aria-hidden": "true" }, icono(r.icono)),
            h("strong", {}, r.titulo),
            h("span", {}, u.descripcionRecursos?.[r.tipo] ?? ""),
            h("span", { dataset: { activity: r.tipo } }),
            h("em", {}, `${r.accion} →`),
          ))),
        h("div", { class: "unit-meter" }, h("label", {}, `Avance de la Unidad ${n} · `,
          h("span", { dataset: { count: u.id } }), h("progress", { dataset: { meter: u.id }, max: "100", value: "0" }))),
        h("p", { dataset: { grade: u.id } }),
      ),
    );
  }

  function listaNatural(items) {
    return items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
  }

  const app = document.getElementById("unidad-app");
  if (app) paginaUnidad(app);
  else portada();
  window.INFOPPlantilla = { h, icono, horas, listaNatural };
})();
