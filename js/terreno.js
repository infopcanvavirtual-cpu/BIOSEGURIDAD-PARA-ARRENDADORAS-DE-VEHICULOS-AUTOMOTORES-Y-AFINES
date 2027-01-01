"use strict";
/*
 * «La arrendadora de Max»: terreno isométrico que se construye con el avance del curso.
 * Cada actividad completada coloca una parte del edificio de su unidad (base, paredes, techo y detalles).
 * Se usa cuando las 3 unidades del curso tienen "edificio" en data/curso.js; si no, ruta.js dibuja la carretera.
 * Solo muestra el progreso: no lo modifica. Recuerda lo ya visto en localStorage (sufijo "terreno") para animar lo nuevo.
 */
(() => {
  const E = 26, OX = 430, OY = 104;
  const punto = (x, y, z = 0) => [OX + (x - y) * E * .866, OY + (x + y) * E * .5 - z * E];
  const pt = (...p) => punto(...p).map(v => v.toFixed(1)).join(",");
  const cara = (f, ...p) => `<polygon fill="${f}" points="${p.map(q => pt(...q)).join(" ")}"/>`;
  // Colores de cada material: [arriba, cara izquierda, cara derecha]
  const C = {
    piso: ["#f4f6fa", "#b9c6da", "#9fb0c9"], azul: ["#5b8fd6", "#2a62ad", "#123a73"], marino: ["#2a62ad", "#123a73", "#0b1f3a"],
    oro: ["#f7dc8b", "#e8c25a", "#c2952a"], blanco: ["#ffffff", "#e6ecf6", "#c5d1e4"], vidrio: ["#e9f4ff", "#bcdcfb", "#8fc0ee"],
    gris: ["#dfe5ee", "#aab7cb", "#8d9cb5"], rojo: ["#f08a7c", "#d9543f", "#b03c2a"],
  };
  const caja = (c, x0, y0, x1, y1, z0, z1) => cara(c[1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]) +
    cara(c[2], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]) + cara(c[0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
  const enIzq = (f, y, x0, x1, z0, z1) => cara(f, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]); // sobre la cara izquierda
  const enDer = (f, x, y0, y1, z0, z1) => cara(f, [x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]); // sobre la cara derecha
  const arbol = (x, y, k = 1) => { const [a, b] = punto(x, y); return `<path d="M${a} ${b}v${-12 * k}" stroke="#7a5a2b" stroke-width="4"/><circle cx="${a}" cy="${b - 22 * k}" r="${13 * k}" fill="#2f8f5b"/><circle cx="${a + 5 * k}" cy="${b - 27 * k}" r="${8 * k}" fill="#56b27e"/>`; };
  const persona = (x, y, ropa) => { const [a, b] = punto(x, y); return `<ellipse cx="${a}" cy="${b}" rx="8" ry="4" fill="#0b1f3a" opacity=".2"/><path d="M${a - 6} ${b}v-13a6 6 0 0 1 12 0v13z" fill="${ropa}"/><circle cx="${a}" cy="${b - 24}" r="5.5" fill="#8a5a3c"/>`; };
  function auto(x, y, c) {
    const rueda = rx => { const [a, b] = punto(x + rx, y + 1.2, .22); return `<ellipse cx="${a}" cy="${b}" rx="5.5" ry="6.5" fill="#0b1f3a"/><ellipse cx="${a}" cy="${b}" rx="2.3" ry="2.8" fill="#c5d1e4"/>`; };
    return caja(c, x, y, x + 2.6, y + 1.2, .22, .8) + caja(C.vidrio, x + .55, y + .12, x + 1.9, y + 1.08, .8, 1.3) +
      caja(c, x + .55, y + .12, x + 1.9, y + 1.08, 1.3, 1.38) + enDer("#f7dc8b", x + 2.6, y + .1, y + .4, .4, .62) + enDer("#f7dc8b", x + 2.6, y + .8, y + 1.1, .4, .62) + rueda(.55) + rueda(2.05);
  }
  const cartel = (x, y, texto, ancho) => { const [a, b] = punto(x, y); return `<path d="M${a} ${b}v-40" stroke="#0b1f3a" stroke-width="5"/><rect x="${a - ancho / 2}" y="${b - 62}" width="${ancho}" height="25" rx="6" fill="#0b1f3a" stroke="#f2cf6b" stroke-width="3"/><text x="${a}" y="${b - 44.5}" class="rot">${texto}</text>`; };
  const techo4 = (x0, y0, x1, y1, z, h, c) => { const A = [x0, y0, z], B = [x1, y0, z], D = [x1, y1, z], F = [x0, y1, z], T = [(x0 + x1) / 2, (y0 + y1) / 2, z + h]; return cara(c[2], A, B, T) + cara(c[2], A, F, T) + cara(c[1], F, D, T) + cara(c[2], B, D, T); };

  // Cada edificio devuelve 4 partes. u, v: esquina de su lote (8 × 8).
  const EDIFICIOS = {
    higiene: (u, v) => [
      caja(C.piso, u + .6, v + .6, u + 7.4, v + 7.4, 0, .22),
      caja(C.blanco, u + 1.2, v + 1.2, u + 6, v + 5.4, .22, 2.7) + enIzq("#5b8fd6", v + 5.4, u + 1.2, u + 6, .22, .8) + enDer("#2a62ad", u + 6, v + 1.2, v + 5.4, .22, .8),
      techo4(u + .8, v + .8, u + 6.4, v + 5.8, 2.7, 1.7, C.azul),
      enIzq("#0b1f3a", v + 5.4, u + 1.7, u + 2.9, .22, 2.1) + enIzq("#2f8f5b", v + 5.4, u + 3.9, u + 5.1, 1.35, 1.75) + enIzq("#2f8f5b", v + 5.4, u + 4.3, u + 4.7, .95, 2.15) +
        enDer("#8fc0ee", u + 6, v + 2.2, v + 4.4, 1.2, 2.1) +
        [3.2, 4.5, 5.8].map(k => { const [a, b] = punto(u + k + .4, v + 6.5, .95); return caja(C.gris, u + k, v + 6.2, u + k + .8, v + 6.8, .22, .95) + `<path d="M${a} ${b}v-12q0-5 6-5v5" fill="none" stroke="#123a73" stroke-width="3"/><circle class="burbuja" cx="${a - 4}" cy="${b - 8}" r="4"/><circle class="burbuja b2" cx="${a + 8}" cy="${b - 4}" r="3"/>`; }).join("") +
        persona(u + 1.6, v + 6.8, "#d9ac32"),
    ],
    taller: (u, v) => {
      const a = u + 1, b = u + 6.6, c = v + 1, d = v + 5, z = 2.6, m = (c + d) / 2;
      return [
        caja(C.piso, u + .6, v + .6, u + 7.4, v + 7.4, 0, .22),
        caja(C.azul, a, c, b, d, .22, z) + cara(C.azul[2], [b, c, z], [b, d, z], [b, m, z + 1.5]),
        cara(C.oro[2], [a - .3, c - .3, z - .1], [b + .3, c - .3, z - .1], [b + .3, m, z + 1.6], [a - .3, m, z + 1.6]) + cara(C.oro[1], [a - .3, d + .3, z - .1], [b + .3, d + .3, z - .1], [b + .3, m, z + 1.6], [a - .3, m, z + 1.6]),
        enIzq("#0b1f3a", d, a + .5, a + 2.5, .22, 2) + enIzq("#0b1f3a", d, a + 3.1, a + 5.1, .22, 2) + enIzq("#f2cf6b", d, a + .5, a + 2.5, 2, 2.2) + enIzq("#f2cf6b", d, a + 3.1, a + 5.1, 2, 2.2) +
          enDer("#bcdcfb", b, c + 1, c + 3, 1.1, 2.1) + auto(u + 1.4, v + 5.7, C.rojo) + persona(u + 5, v + 6.5, "#2a62ad") +
          (() => { const [x, y] = punto(u + 2.6, v + 6.2, 1.9); return [[-22, 0, 5], [-6, -8, 7], [12, 2, 5], [24, 8, 4]].map(([i, j, r], k) => `<circle class="burbuja${k % 2 ? " b2" : ""}" cx="${x + i}" cy="${y + j}" r="${r}"/>`).join(""); })(),
      ];
    },
    ventas: (u, v) => [
      caja(C.piso, u + .6, v + .6, u + 7.4, v + 7.4, 0, .22),
      caja(C.vidrio, u + 1, v + 1, u + 6.4, v + 5.2, .22, 2.7) + [1, 2.35, 3.7, 5.05, 6.3].map(k => enIzq("#123a73", v + 5.2, u + k, u + k + .1, .22, 2.7)).join("") + [1, 2.4, 3.8, 5.1].map(k => enDer("#0b1f3a", u + 6.4, v + k, v + k + .1, .22, 2.7)).join(""),
      caja(C.marino, u + .6, v + .6, u + 6.9, v + 5.7, 2.7, 3.1) + caja(C.oro, u + .6, v + .6, u + 6.9, v + 5.7, 3.1, 3.3) + caja(C.blanco, u + 2, v + 1.8, u + 3.4, v + 3, 3.3, 3.8),
      enIzq("#0b1f3a", v + 5.2, u + 3, u + 4.4, .22, 2) + (() => { const x0 = u + 2.6, x1 = u + 4.8; return [0, 1, 2, 3].map(k => cara(k % 2 ? "#fff" : "#d9ac32", [x0 + k * .55, v + 5.2, 2.35], [x0 + k * .55 + .55, v + 5.2, 2.35], [x0 + k * .55 + .55, v + 6, 1.95], [x0 + k * .55, v + 6, 1.95])).join(""); })() +
        auto(u + 4.5, v + 6, C.oro) + persona(u + 1.6, v + 6.4, "#123a73") + persona(u + 3.1, v + 6.9, "#d9543f"),
    ],
  };
  const caseta = (u, v) => caja(C.piso, u + 1.6, v + 1.6, u + 6.2, v + 6.2, 0, .22) + caja(C.azul, u + 2, v + 2, u + 5.8, v + 5.8, .22, 2.4) + techo4(u + 1.6, v + 1.6, u + 6.2, v + 6.2, 2.4, 1.9, C.oro) +
    enIzq("#0b1f3a", v + 5.8, u + 3.3, u + 4.4, .22, 1.8) + enDer("#cfe4ff", u + 5.8, v + 2.6, v + 3.6, 1, 1.9) + enDer("#cfe4ff", u + 5.8, v + 4.2, v + 5.2, 1, 1.9) + cartel(u + 1.1, v + 7, "MAX", 56);

  const LOTES = [[0, 10], [0, 0], [10, 0]], BASE_MAX = [10, 10];
  const lote = ([u, v], estado) => cara(estado === "bloqueada" ? "#b4c0d3" : "#dbe7f7", [u + .3, v + .3], [u + 7.7, v + .3], [u + 7.7, v + 7.7], [u + .3, v + 7.7]) +
    `<polygon class="lindero" points="${[[u + .6, v + .6], [u + 7.4, v + .6], [u + 7.4, v + 7.4], [u + .6, v + 7.4]].map(q => pt(...q)).join(" ")}"/>`;
  const cono = (x, y) => { const [a, b] = punto(x, y); return `<path d="M${a - 9} ${b}h18l-5-3-3-15h-2l-3 15z" fill="#e8742c"/><path d="M${a - 3.5} ${b - 8}h7" stroke="#fff" stroke-width="3"/>`; };
  const tablas = (u, v) => caja(C.oro, u + 2.5, v + 3, u + 5.5, v + 3.6, 0, .3) + caja(C.oro, u + 2.7, v + 3.9, u + 5.7, v + 4.5, 0, .3) + cono(u + 1.5, v + 5.5) + cono(u + 6, v + 6.2) + cono(u + 6.3, v + 1.8);

  window.INFOPTerreno = {
    sirve: curso => curso.unidades.length === 3 && curso.unidades.every(u => EDIFICIOS[u.edificio?.tipo]),

    crear(mapa, M, curso, P) {
      const { el, icono } = M, CLAVE = P.prefix + "terreno";
      const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } };
      const guardar = v => { try { localStorage.setItem(CLAVE, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
      const porc = (x, y, z) => { const [a, b] = punto(x, y, z); return `left:${a / 860 * 100}%;top:${b / 610 * 100}%`; };
      const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
      let antes = leer(), firma = "", pendiente = null;
      mapa.dataset.modo = "terreno";

      // Las piezas nuevas esperan a que el terreno esté a la vista.
      const mirar = new IntersectionObserver(e => {
        if (!e[0].isIntersecting || !pendiente || document.querySelector(".guia")) return;
        const f = pendiente; pendiente = null; f();
      }, { threshold: .45 });
      mirar.observe(mapa);

      function pintar() {
        const guia = window.INFOPGuia?.hecha?.() ?? false;
        const U = curso.unidades, n = U.map(u => P.activities.filter(a => P.done(a, u.id)).length);
        const abiertas = U.map(u => P.unlocked(u.id)), ok = U.map(u => P.passed(u.id));
        const ahora = { n, guia, abiertas }, nuevaFirma = JSON.stringify([ahora, ok]);
        if (nuevaFirma === firma) return;
        firma = nuevaFirma;
        const previo = antes ?? { n: n.map(() => 0), guia: false, abiertas: abiertas.map((_, i) => i === 0) };
        const sig = M.siguiente(), activa = sig ? U.indexOf(sig.unidad) : -1, todo = !sig;

        let turno = 0;
        const edificio = i => {
          const [u, v] = LOTES[i], estado = !abiertas[i] ? "bloqueada" : "abierta";
          const partes = EDIFICIOS[U[i].edificio.tipo](u, v).slice(0, n[i]);
          return `<g class="edificio" data-lote="${i}">${lote(LOTES[i], estado)}${n[i] === 0 && abiertas[i] ? tablas(u, v) : ""}` +
            partes.map((h, k) => `<g class="pieza${k >= (previo.n[i] ?? 0) ? " nueva" : ""}"${k >= (previo.n[i] ?? 0) ? ` style="animation-delay:${turno++ * 420}ms"` : ""}>${h}</g>`).join("") + "</g>";
        };
        const [mu, mv] = BASE_MAX;
        const via = "#8ea4c4", raya = (a, b) => `<path class="raya" d="M${pt(...a)}L${pt(...b)}"/>`;
        const ruta = (c, clase) => { const [x0, y0] = punto(-.2, 8.4), [x1, y1] = punto(15.6, 8.4); return `<g class="viaje ${clase}" style="--vx:${(x1 - x0).toFixed(0)}px;--vy:${(y1 - y0).toFixed(0)}px">${auto(-.2, 8.4, c)}</g>`; };
        const arte = `<svg viewBox="0 0 860 610" aria-hidden="true">` +
          caja(["#c3d6ee", "#7f9ac0", "#64809f"], 0, 0, 18, 18, -.7, 0) +
          cara(via, [0, 8], [18, 8], [18, 10], [0, 10]) + cara(via, [8, 0], [10, 0], [10, 18], [8, 18]) +
          raya([.4, 9], [7.8, 9]) + raya([10.4, 9], [17.8, 9]) + raya([9, .4], [9, 7.8]) + raya([9, 10.4], [9, 17.8]) +
          edificio(1) + arbol(7.4, .7) + arbol(.7, 7.4, .9) + edificio(2) + arbol(17.3, .9) + arbol(10.6, 7.5, .8) +
          (ok.some(Boolean) ? ruta(C.blanco, "") : "") + (todo ? ruta(C.rojo, "v2") : "") +
          arbol(.8, 10.8) + edificio(0) + arbol(7.4, 17.3, .9) +
          `<g class="edificio" data-lote="max">${lote(BASE_MAX)}${guia ? `<g class="pieza${previo.guia ? "" : " nueva"}"${previo.guia ? "" : ` style="animation-delay:${turno++ * 420}ms"`}>${caseta(mu, mv)}</g>` : tablas(mu, mv)}</g>` +
          arbol(17.2, 11, .9) + arbol(11, 17.3, .8) + "</svg>";
        const caja0 = el("div", { class: "terreno-arte" });
        caja0.innerHTML = arte;

        const pin = (i, x, y, z) => {
          const u = U[i], libre = abiertas[i];
          const marca = el("span", { class: "hito" }, !libre ? icono("i-lock") : ok[i] ? icono("i-ok") : String(Number(u.id)));
          const texto = el("span", { class: "rotulo" }, el("strong", {}, u.edificio.nombre),
            el("span", { class: "estado" }, `Unidad ${Number(u.id)} · ${!libre ? "bloqueada" : ok[i] && n[i] === P.activities.length ? "inaugurada" : `${n[i]} de ${P.activities.length} partes`}`));
          const a = libre ? el("a", { class: "parada-enlace", href: `unidades/und-${u.id}/index.html` }, marca, texto) : el("button", { type: "button", class: "parada-enlace" }, marca, texto);
          if (!libre) a.onclick = () => M.celebrar("Este lote tiene candado", "Aprueba la evaluación de la unidad anterior para empezar a construir aquí.", "alerta");
          return el("li", { class: "parada" + (i === activa ? " aqui" : "") + (libre && previo.abiertas[i] === false ? " abre" : ""), "data-estado": !libre ? "bloqueada" : ok[i] ? "aprobada" : "abierta", style: porc(x, y, z) }, a);
        };
        const alto = i => n[i] === 0 ? 1.7 : n[i] === 1 ? 2 : n[i] === 2 ? 3.6 : 5;
        const lista = el("ol", { class: "paradas" }, LOTES.map(([u, v], i) => pin(i, u + 4, v + 4, alto(i))),
          el("li", { class: "parada lote-max", "data-estado": guia ? "aprobada" : "abierta", style: porc(mu + 4, mv + 4, guia ? 5 : 1.7) },
            el("button", { type: "button", class: "parada-enlace", "data-guia": "jugar" }, el("span", { class: "hito" }, icono(guia ? "i-ok" : "i-hammer")),
              el("span", { class: "rotulo" }, el("strong", {}, "Caseta de Max"), el("span", { class: "estado" }, guia ? "Guía completada" : "Juega la guía")))));
        // Max espera junto al lote que toca construir.
        const [lu, lv] = LOTES[Math.max(activa, 0)];
        const max = el("img", { class: "terreno-max", alt: "", src: M.img(todo ? "salta" : "presenta"), style: activa >= 0 ? porc(lu + 7.9, lv + 3.9, 0) : porc(9, 17.4, 0) });
        mapa.classList.toggle("completo", todo);
        // En el teléfono los marcadores van sin texto y los nombres se leen en esta lista.
        const leyenda = el("ul", { class: "terreno-lista" }, [...lista.children].map(li => {
          const copia = li.firstChild.cloneNode(true); copia.className = "fila";
          if (li.firstChild.onclick) copia.onclick = li.firstChild.onclick;
          return el("li", { class: li.className.replace("parada", "renglon"), "data-estado": li.dataset.estado }, copia);
        }));
        mapa.replaceChildren(el("div", { class: "terreno-escena" }, caja0, max, lista), leyenda);

        const novedad = turno > 0 && !quieto;
        mapa.classList.toggle("espera", novedad);
        antes = ahora;
        if (!novedad) { guardar(ahora); return; }
        pendiente = () => {
          mapa.classList.remove("espera"); mapa.classList.add("construye");
          guardar(ahora);
          const inaugura = U.findIndex((_, i) => n[i] === P.activities.length && (previo.n[i] ?? 0) < n[i]);
          setTimeout(() => {
            mapa.classList.remove("construye");
            if (inaugura < 0) return;
            M.confeti?.(mapa);
            M.celebrar(todo ? "¡Terminaste la arrendadora!" : `¡Inauguraste: ${U[inaugura].edificio.nombre}!`, todo ? "Completaste todas las unidades del curso." : "Ya puedes empezar a construir el siguiente lote.", todo ? "trofeo" : "salta");
          }, turno * 420 + 700);
        };
        mirar.unobserve(mapa); mirar.observe(mapa);
        // Si vuelve de completar algo, lo lleva a ver la construcción.
        if (!document.querySelector(".guia") && n.some(Boolean)) setTimeout(() => {
          if (pendiente && mapa.clientWidth && !document.querySelector(".guia")) mapa.closest("section").scrollIntoView({ block: "start", behavior: "smooth" });
        }, 700);
      }
      // Al cerrar la guía se construye la caseta.
      window.addEventListener("infop:guia", () => setTimeout(() => { if (pendiente) { mirar.unobserve(mapa); mirar.observe(mapa); } }, 50));
      return pintar;
    },
  };
})();
