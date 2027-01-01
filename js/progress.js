"use strict";
(() => {
  // Unidades, recursos y reglas salen de data/curso.js; los valores por defecto mantienen la versión anterior.
  const curso = window.INFOP_CURSO || {};
  const activities = curso.recursos?.map(r => r.tipo) ?? ["presentacion", "material", "juego", "evaluacion"];
  const units = curso.unidades?.map(u => u.id) ?? ["01", "02", "03"];
  const QUESTIONS = curso.evaluacion?.preguntasPorIntento ?? 10;
  const TOTAL_POINTS = QUESTIONS * units.length;
  const TOTAL_ACTIVITIES = activities.length * units.length;
  const fromPath = location.pathname.match(/\/und-(\d{2})\//)?.[1];
  const current = units.includes(fromPath) ? fromPath : undefined;
  const usuario = window.INFOPLti?.usuario?.();
  const prefix = (curso.id ? curso.id.replace(/^infop-/, "infop.") : "infop.bioseguridad") + ".v1." + (usuario ? "u" + usuario.replace(/[^\w]/g, "_") + "." : "");
  const attemptsPrefix = prefix + "intento.";
  // Reglas de aprobación (revisión 2026-12-01): 8 de 10 por unidad, 2 intentos, se conserva el mejor.
  const PASS = curso.evaluacion?.aprobarUnidad ?? 8;
  const MAX_ATTEMPTS = curso.evaluacion?.intentos ?? 2;
  const temporary = new Map();
  let persistent = true;
  function read(key) {
    try { return temporary.get(key) ?? localStorage.getItem(key); }
    catch { persistent = false; return temporary.get(key); }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); }
    catch { persistent = false; temporary.set(key, value); }
  }
  function activityKey(unit, activity) { return prefix + "und-" + unit + "." + activity; }
  function pendingAttempts() {
    const keys = new Set(temporary.keys());
    try { for (const key of Object.keys(localStorage)) keys.add(key); }
    catch { persistent = false; }
    const result = [];
    for (const key of keys) {
      if (!key.startsWith(attemptsPrefix)) continue;
      try {
        const a = JSON.parse(read(key));
        if (a?.schemaVersion === 1 && units.includes(a.unitId) && a.attemptId === key.slice(attemptsPrefix.length) &&
            Number.isInteger(a.correctCount) && a.correctCount >= 0 && a.correctCount <= QUESTIONS &&
            Array.isArray(a.responses) && a.responses.length === QUESTIONS) result.push(a);
      } catch { /* Un registro ilegible no impide consultar los demás. */ }
    }
    return result;
  }
  // Avance según el servidor (solo con sesión de Moodle). Manda sobre lo guardado en el navegador:
  // así la persona puede seguir en otro teléfono, o repetir el curso en otra promoción.
  const serverKey = prefix + "servidor";
  function server(unit) {
    try { const u = JSON.parse(read(serverKey) || "{}")[unit]; return Number.isInteger(u?.usados) ? u : null; }
    catch { return null; }
  }
  function setServer(unidades) {
    if (!usuario || !unidades) return;
    write(serverKey, JSON.stringify(unidades));
    renderizar();
  }
  function passed(unit) {
    const s = server(unit);
    return s ? (s.mejor ?? -1) >= PASS : pendingAttempts().some(a => a.unitId === unit && a.correctCount >= PASS);
  }
  function attemptsUsed(unit) { return server(unit)?.usados ?? pendingAttempts().filter(a => a.unitId === unit).length; }
  function attemptsLeft(unit = current) { return Math.max(0, MAX_ATTEMPTS - attemptsUsed(unit)); }
  function unlocked(unit) { return units.includes(unit) && units.slice(0,units.indexOf(unit)).every(passed); }
  function done(activity, unit = current) {
    return activity === "evaluacion" ? passed(unit) : Boolean(read(activityKey(unit, activity)));
  }
  if (current && !unlocked(current)) {
    location.replace("../../index.html?blocked=" + current);
  }
  function complete(activity) {
    if (!current || !unlocked(current) || !activities.includes(activity)) return;
    const key = activityKey(current, activity);
    const nueva = !read(key);
    if (nueva) write(key, new Date().toISOString());
    renderizar();
    if (nueva) window.dispatchEvent(new CustomEvent("infop:actividad", {detail:{unitId:current, activity}}));
    if (!persistent && !document.getElementById("storage-warning")) {
      const msg = document.createElement("p");
      msg.id = "storage-warning"; msg.setAttribute("role", "status");
      msg.textContent = "El navegador bloquea el guardado. El resultado solo está disponible en esta página.";
      document.querySelector("main")?.append(msg);
    }
  }
  // responses: lista de {questionId, choice} (banco) o de índices (formato anterior).
  function saveQuiz(attemptId, responses, correctCount, meta = {}) {
    if (!current || !unlocked(current) || responses.length !== QUESTIONS || !Number.isInteger(correctCount) || correctCount < 0 || correctCount > QUESTIONS) return;
    const key = attemptsPrefix + attemptId;
    if (!read(key) && !meta.unidades && attemptsLeft(current) <= 0) { renderizar(); return; }
    if (!read(key)) {
      const record = {schemaVersion:1, courseId:curso.id || "infop-bioseguridad", unitId:current,
        assessmentId:(curso.id || "bio") + "-u" + current, bankVersion:meta.bankVersion ?? 1, attemptId, finishedAt:new Date().toISOString(),
        responses:responses.map((r,i) => typeof r === "object" ? {questionId:r.questionId, choice:r.choice} : {questionId:"u" + current + "-q" + (i+1), choice:r}),
        correctCount, questionCount:responses.length, syncStatus:meta.unidades ? "servidor" : "local"};
      write(key, JSON.stringify(record));
      if (usuario && meta.unidades) write(serverKey, JSON.stringify(meta.unidades)); // avance que devolvió el servidor
      window.dispatchEvent(new CustomEvent("infop:quiz-attempt", {detail:record}));
    }
    if (correctCount >= PASS) complete("evaluacion");
    else renderizar();
  }
  const fmt = new Intl.NumberFormat("es-HN", {maximumFractionDigits:2});
  function renderizar() {
    const attempts = pendingAttempts();
    const bestByUnit = new Map();
    for (const attempt of attempts) {
      bestByUnit.set(attempt.unitId, Math.max(bestByUnit.get(attempt.unitId) || 0, attempt.correctCount));
    }
    for (const unit of units) {
      const s = server(unit);
      if (s) Number.isInteger(s.mejor) ? bestByUnit.set(unit, s.mejor) : bestByUnit.delete(unit);
    }
    const best = unit => bestByUnit.get(unit) || 0;
    const finished = (activity,unit) => done(activity,unit);
    const counts = Object.fromEntries(units.map(u => [u, activities.filter(a => finished(a,u)).length]));
    const total = Object.values(counts).reduce((sum,n) => sum+n,0);
    const percent = Math.round(total/TOTAL_ACTIVITIES*100);
    for (const id of ["porcentaje","porcentaje-detalle","porcentaje-lateral"]) {
      const el=document.getElementById(id); if(el) el.textContent=percent+"%";
    }
    for (const id of ["barra-progreso","barra-detalle","barra-lateral"]) {
      const el=document.getElementById(id); if(el) el.style.width=percent+"%";
    }
    for (const id of ["barra-accesible","barra-detalle-accesible"]) document.getElementById(id)?.setAttribute("aria-valuenow", percent);
    const state=document.getElementById("estado-progreso");
    if(state) state.textContent=total+" de "+TOTAL_ACTIVITIES+" actividades completadas";
    const unitPercent = n => Math.round(n*100/activities.length);
    document.querySelectorAll("[data-meter]").forEach(el => { el.value=unitPercent(counts[el.dataset.meter] || 0); });
    document.querySelectorAll("[data-count]").forEach(el => {
      const n=counts[el.dataset.count] || 0; el.textContent=unitPercent(n)+" % · "+n+" de "+activities.length+" actividades";
    });
    document.querySelectorAll("[data-activity]").forEach(el => {
      const completed=finished(el.dataset.activity, el.closest("[data-unit]")?.dataset.unit || current);
      el.classList.toggle("actividad-completada",completed);
      const u=el.closest("[data-unit]")?.dataset.unit || current;
      const failed=el.dataset.activity === "evaluacion" && bestByUnit.has(u) && !completed;
      el.dataset.state=completed?"complete":!unlocked(u)?"locked":failed?"failed":"pending";
      el.textContent=completed?"✓ Completada":!unlocked(u)?"Bloqueada":failed?(attemptsLeft(u)>0?"No aprobada · Reintentar":"No aprobada · Sin intentos"):"Pendiente";
    });
    document.querySelectorAll("[data-grade]").forEach(el => {
      const u=el.dataset.grade;
      el.textContent=bestByUnit.has(u) ? "Mejor cuestionario: "+best(u)+" de "+QUESTIONS+" aciertos · Aporte al curso: "+fmt.format(best(u)*100/TOTAL_POINTS)+" puntos" :
        finished("evaluacion",u) ? "Cuestionario anterior sin puntaje guardado. Repite para registrar la nota." : "Cuestionario pendiente";
    });
    document.querySelectorAll("a.unit-card, a[data-unit-link]").forEach(el => {
      const u=(el.getAttribute("href") || el.dataset.originalHref || "").match(/und-(\d{2})/ )?.[1];
      if(!u || !units.includes(u)) return;
      if(!el.dataset.originalHref) el.dataset.originalHref=el.getAttribute("href");
      const open=unlocked(u); const badge=el.querySelector(".badge");
      if(open) {el.setAttribute("href",el.dataset.originalHref);el.removeAttribute("aria-disabled");}
      else {el.removeAttribute("href");el.setAttribute("aria-disabled","true");}
      if(badge) {badge.textContent=!open?"Bloqueada":passed(u)?"Aprobada":"Disponible";badge.dataset.state=!open?"locked":passed(u)?"complete":"progress";}
      const cta=el.querySelector(".unit-cta"); if(cta) cta.textContent=open?"Abrir unidad →":"Requiere aprobar la unidad anterior";
    });
    const grade=document.querySelector("[data-total-grade]");
    window.dispatchEvent(new CustomEvent("infop:progreso"));
    if(grade) grade.textContent=fmt.format(units.reduce((s,u)=>s+best(u),0)*100/TOTAL_POINTS)+" / 100 puntos";
  }
  window.INFOPProgress={prefix,units,activities,current,done,complete,renderizar,saveQuiz,pendingAttempts,passed,unlocked,setServer,attemptsUsed,attemptsLeft,PASS,MAX_ATTEMPTS};
  window.addEventListener("storage",renderizar);
  window.addEventListener("pageshow",renderizar);
  document.addEventListener("DOMContentLoaded",renderizar);
  if (usuario) window.INFOPLti.api("/sesion").then(s => setServer(s.unidades)).catch(() => { /* sin conexión: se usa lo guardado */ });
})();
