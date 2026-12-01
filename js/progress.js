"use strict";
(() => {
  const activities = ["presentacion", "material", "juego", "evaluacion"];
  const units = ["01", "02", "03"];
  const current = location.pathname.match(/\/und-(0[123])\//)?.[1];
  const prefix = "infop.bioseguridad.v1.";
  const attemptsPrefix = prefix + "intento.";
  // Reglas de aprobación (revisión 2026-12-01): 8 de 10 por unidad, 2 intentos, se conserva el mejor.
  const PASS = 8;
  const MAX_ATTEMPTS = 2;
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
            Number.isInteger(a.correctCount) && a.correctCount >= 0 && a.correctCount <= 10 &&
            Array.isArray(a.responses) && a.responses.length === 10) result.push(a);
      } catch { /* Un registro ilegible no impide consultar los demás. */ }
    }
    return result;
  }
  function passed(unit) { return pendingAttempts().some(a => a.unitId === unit && a.correctCount >= PASS); }
  function attemptsUsed(unit) { return pendingAttempts().filter(a => a.unitId === unit).length; }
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
    if (!read(key)) write(key, new Date().toISOString());
    renderizar();
    if (!persistent && !document.getElementById("storage-warning")) {
      const msg = document.createElement("p");
      msg.id = "storage-warning"; msg.setAttribute("role", "status");
      msg.textContent = "El navegador bloquea el guardado. El resultado solo está disponible en esta página.";
      document.querySelector("main")?.append(msg);
    }
  }
  function saveQuiz(attemptId, responses, correctCount) {
    if (!current || !unlocked(current) || responses.length !== 10 || !Number.isInteger(correctCount) || correctCount < 0 || correctCount > 10) return;
    const key = attemptsPrefix + attemptId;
    if (!read(key) && attemptsLeft(current) <= 0) { renderizar(); return; }
    if (!read(key)) {
      const record = {schemaVersion:1, courseId:"infop-bioseguridad", unitId:current,
        assessmentId:"bio-u" + current, bankVersion:1, attemptId, finishedAt:new Date().toISOString(),
        responses:responses.map((choice,i) => ({questionId:"u" + current + "-q" + (i+1), choice})),
        correctCount, questionCount:responses.length, syncStatus:"local"};
      write(key, JSON.stringify(record));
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
    const best = unit => bestByUnit.get(unit) || 0;
    const finished = (activity,unit) => done(activity,unit);
    const counts = Object.fromEntries(units.map(u => [u, activities.filter(a => finished(a,u)).length]));
    const total = Object.values(counts).reduce((sum,n) => sum+n,0);
    const percent = Math.round(total/12*100);
    for (const id of ["porcentaje","porcentaje-detalle","porcentaje-lateral"]) {
      const el=document.getElementById(id); if(el) el.textContent=percent+"%";
    }
    for (const id of ["barra-progreso","barra-detalle","barra-lateral"]) {
      const el=document.getElementById(id); if(el) el.style.width=percent+"%";
    }
    for (const id of ["barra-accesible","barra-detalle-accesible"]) document.getElementById(id)?.setAttribute("aria-valuenow", percent);
    const state=document.getElementById("estado-progreso");
    if(state) state.textContent=total+" de 12 actividades completadas";
    document.querySelectorAll("[data-meter]").forEach(el => { el.value=counts[el.dataset.meter]*25; });
    document.querySelectorAll("[data-count]").forEach(el => {
      const n=counts[el.dataset.count]; el.textContent=n*25+" % · "+n+" de 4 actividades";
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
      el.textContent=bestByUnit.has(u) ? "Mejor cuestionario: "+best(u)+" de 10 aciertos · Aporte al curso: "+fmt.format(best(u)*100/30)+" puntos" :
        finished("evaluacion",u) ? "Cuestionario anterior sin puntaje guardado. Repite para registrar la nota." : "Cuestionario pendiente";
    });
    document.querySelectorAll("a.unit-card, a[data-unit-link]").forEach(el => {
      const u=(el.getAttribute("href") || el.dataset.originalHref || "").match(/und-(0[123])/ )?.[1];
      if(!u) return;
      if(!el.dataset.originalHref) el.dataset.originalHref=el.getAttribute("href");
      const open=unlocked(u); const badge=el.querySelector(".badge");
      if(open) {el.setAttribute("href",el.dataset.originalHref);el.removeAttribute("aria-disabled");}
      else {el.removeAttribute("href");el.setAttribute("aria-disabled","true");}
      if(badge) {badge.textContent=!open?"Bloqueada":passed(u)?"Aprobada":"Disponible";badge.dataset.state=!open?"locked":passed(u)?"complete":"progress";}
      const cta=el.querySelector(".unit-cta"); if(cta) cta.textContent=open?"Abrir unidad →":"Requiere aprobar la unidad anterior";
    });
    const grade=document.querySelector("[data-total-grade]");
    if(grade) grade.textContent=fmt.format(units.reduce((s,u)=>s+best(u),0)*100/30)+" / 100 puntos";
  }
  window.INFOPProgress={done,complete,renderizar,saveQuiz,pendingAttempts,passed,unlocked,attemptsUsed,attemptsLeft,PASS,MAX_ATTEMPTS};
  window.addEventListener("storage",renderizar);
  window.addEventListener("pageshow",renderizar);
  document.addEventListener("DOMContentLoaded",renderizar);
})();
